import { connectDB } from "@/backend/config/db";
import { hashPassword } from "@/backend/services/auth.service";
import {
  User,
  Service,
  Provider,
  AllocationCounter,
  Subscription,
} from "@/backend/models";
import {
  DEFAULT_MONTHLY_QUOTA,
  SAMPLE_BUSINESS_PROFILES,
  SERVICE_CATALOG,
  SERVICE_CODES,
} from "@/shared/constants/services";

export async function seedDatabase(): Promise<{
  seeded: boolean;
  servicesCount: number;
  providersCount: number;
}> {
  await connectDB();

  const serviceMap = new Map<string, string>();
  for (const code of SERVICE_CODES) {
    const def = SERVICE_CATALOG[code];
    let doc = await Service.findOne({
      $or: [{ code: def.code }, { name: def.code }, { name: def.name }],
    });
    if (!doc) {
      doc = await Service.create({
        code: def.code,
        name: def.name,
        description: def.description,
        isActive: true,
      });
    } else if (!doc.code) {
      doc.code = def.code;
      doc.name = def.name;
      doc.description = def.description;
      await doc.save();
    }
    serviceMap.set(code, doc._id.toString());

    const counter = await AllocationCounter.findOne({ serviceId: doc._id });
    if (!counter) {
      await AllocationCounter.create({
        serviceId: doc._id,
        rotationPosition: 0,
      });
    }
  }

  const adminEmail = "admin@prowider.in";
  const adminUser = await User.findOne({ email: adminEmail });
  if (!adminUser) {
    await User.create({
      name: "Prowider Operations Admin",
      email: adminEmail,
      mobile: "9000000000",
      passwordHash: await hashPassword("Admin@123"),
      role: "admin",
      status: "active",
    });
  }

  const providerPasswordHash = await hashPassword("Provider@123");

  for (let i = 1; i <= 8; i++) {
    const code = `Provider ${i}`;
    const profile = SAMPLE_BUSINESS_PROFILES[code];

    let user = await User.findOne({ email: profile.email });
    if (!user) {
      user = await User.create({
        name: profile.providerName,
        email: profile.email,
        mobile: profile.mobile,
        passwordHash: providerPasswordHash,
        role: "provider",
        status: "active",
      });
    }

    const existingProvider = await Provider.findOne({
      $or: [
        { providerCode: code },
        { providerName: code },
        { providerName: profile.providerName },
      ],
    });

    if (!existingProvider) {
      const servicesOffered = profile.serviceCodes.map(
        (sc) => serviceMap.get(sc)!
      );
      const provider = await Provider.create({
        userId: user._id,
        providerCode: code,
        providerName: profile.providerName,
        ownerName: profile.ownerName,
        city: profile.city,
        contactEmail: profile.email,
        contactMobile: profile.mobile,
        servicesOffered,
        monthlyQuota: DEFAULT_MONTHLY_QUOTA,
        monthlyLeadCount: 0,
        isActive: true,
        isSample: true,
        subscriptionStatus: "active",
      });

      const now = new Date();
      const renewalDate = new Date(now);
      renewalDate.setMonth(renewalDate.getMonth() + 1);

      await Subscription.create({
        providerId: provider._id,
        status: "active",
        monthlyQuota: DEFAULT_MONTHLY_QUOTA,
        startDate: now,
        renewalDate,
      });
    }
  }

  const [servicesCount, providersCount] = await Promise.all([
    Service.countDocuments(),
    Provider.countDocuments(),
  ]);

  return { seeded: true, servicesCount, providersCount };
}
