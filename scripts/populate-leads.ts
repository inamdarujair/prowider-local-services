import { existsSync } from "fs";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
} else if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

import { connectDB } from "../src/backend/config/db";
import type { Types } from "mongoose";
import { Lead, LeadAssignment, Provider, Service } from "../src/backend/models";
import { seedDatabase } from "../src/backend/jobs/seed";
import { allocateLead } from "../src/backend/services/allocation.service";

interface SyntheticLeadSeed {
  customerName: string;
  mobile: string;
  city: "Mumbai" | "Pune" | "Thane" | "Navi Mumbai" | "Nagpur" | "Nashik";
  serviceName: "Service 1" | "Service 2" | "Service 3";
  description: string;
  daysAgo: number;
}

const SYNTHETIC_ENQUIRIES: SyntheticLeadSeed[] = [
  // Day 6 ago (6 leads)
  {
    customerName: "Aarav Deshmukh",
    mobile: "9820001001",
    city: "Mumbai",
    serviceName: "Service 1",
    description: "Complete electrical panel upgrade and earthing check for 3BHK apartment in Bandra.",
    daysAgo: 6,
  },
  {
    customerName: "Priya Kulkarni",
    mobile: "9820001002",
    city: "Pune",
    serviceName: "Service 2",
    description: "Commercial HVAC duct cleaning and chiller preventive maintenance for IT office.",
    daysAgo: 6,
  },
  {
    customerName: "Rohan Joshi",
    mobile: "9820001003",
    city: "Thane",
    serviceName: "Service 3",
    description: "Multi-floor fire safety audit and electrical load balancing for retail complex.",
    daysAgo: 6,
  },
  {
    customerName: "Sneha Patil",
    mobile: "9820001004",
    city: "Navi Mumbai",
    serviceName: "Service 1",
    description: "Concealed plumbing leak detection and bathroom waterproofing in Vashi.",
    daysAgo: 6,
  },
  {
    customerName: "Vikram Shinde",
    mobile: "9820001005",
    city: "Nagpur",
    serviceName: "Service 2",
    description: "Industrial generator servicing and AMC setup for warehouse facility.",
    daysAgo: 6,
  },

  // Day 5 ago (5 leads)
  {
    customerName: "Ananya Iyer",
    mobile: "9820001006",
    city: "Nashik",
    serviceName: "Service 1",
    description: "Inverter and solar backup wiring installation for independent bungalow.",
    daysAgo: 5,
  },
  {
    customerName: "Kabir Nair",
    mobile: "9820001007",
    city: "Mumbai",
    serviceName: "Service 2",
    description: "Central air-conditioning compressor overhaul for diagnostic clinic in Andheri.",
    daysAgo: 5,
  },
  {
    customerName: "Meera Gokhale",
    mobile: "9820001008",
    city: "Pune",
    serviceName: "Service 3",
    description: "Enterprise BMS integration, CCTV backbone, and access control rollout.",
    daysAgo: 5,
  },
  {
    customerName: "Siddharth Chavan",
    mobile: "9820001009",
    city: "Thane",
    serviceName: "Service 1",
    description: "Modular kitchen chimney ducting and dedicated appliance circuit wiring.",
    daysAgo: 5,
  },
  {
    customerName: "Kavya Rao",
    mobile: "9820001010",
    city: "Navi Mumbai",
    serviceName: "Service 2",
    description: "Facility electrical compliance inspection and UPS battery bank replacement.",
    daysAgo: 5,
  },

  // Day 4 ago (6 leads)
  {
    customerName: "Aditya Sawant",
    mobile: "9820001011",
    city: "Nagpur",
    serviceName: "Service 3",
    description: "Turnkey office fit-out including networking, lighting, and HVAC commissioning.",
    daysAgo: 4,
  },
  {
    customerName: "Neha Bhosale",
    mobile: "9820001012",
    city: "Nashik",
    serviceName: "Service 1",
    description: "Bathroom fittings replacement and overhead tank booster pump installation.",
    daysAgo: 4,
  },
  {
    customerName: "Omkar Jadhav",
    mobile: "9820001013",
    city: "Mumbai",
    serviceName: "Service 2",
    description: "Quarterly commercial kitchen exhaust hood cleaning for Powai restaurant.",
    daysAgo: 4,
  },
  {
    customerName: "Ishita Sengupta",
    mobile: "9820001014",
    city: "Pune",
    serviceName: "Service 1",
    description: "Smart home lighting automation and MCB distribution board upgrade in Kothrud.",
    daysAgo: 4,
  },
  {
    customerName: "Pranav More",
    mobile: "9820001015",
    city: "Thane",
    serviceName: "Service 2",
    description: "Co-working space acoustic paneling and VRF air-conditioning servicing.",
    daysAgo: 4,
  },
  {
    customerName: "Tanvi Kadam",
    mobile: "9820001016",
    city: "Navi Mumbai",
    serviceName: "Service 3",
    description: "Multi-site cold storage temperature monitoring and backup power setup.",
    daysAgo: 4,
  },

  // Day 3 ago (6 leads)
  {
    customerName: "Harshvardhan Kale",
    mobile: "9820001017",
    city: "Nagpur",
    serviceName: "Service 1",
    description: "Full house repainting preparation and moisture-proofing treatment.",
    daysAgo: 3,
  },
  {
    customerName: "Riya Phadke",
    mobile: "9820001018",
    city: "Nashik",
    serviceName: "Service 2",
    description: "Commercial RO water plant maintenance and pressure pump calibration.",
    daysAgo: 3,
  },
  {
    customerName: "Nikhil Pawar",
    mobile: "9820001019",
    city: "Mumbai",
    serviceName: "Service 3",
    description: "Corporate headquarters electrical safety audit and earthing pit testing.",
    daysAgo: 3,
  },
  {
    customerName: "Divya Marathe",
    mobile: "9820001020",
    city: "Pune",
    serviceName: "Service 2",
    description: "Warehouse LED high-bay lighting retrofit and power factor correction.",
    daysAgo: 3,
  },
  {
    customerName: "Arjun Wagh",
    mobile: "9820001021",
    city: "Thane",
    serviceName: "Service 1",
    description: "Split AC installation and copper piping concealment for 2 bedrooms.",
    daysAgo: 3,
  },
  {
    customerName: "Pooja Rane",
    mobile: "9820001022",
    city: "Navi Mumbai",
    serviceName: "Service 2",
    description: "Hospitality laundry boiler inspection and steam line insulation check.",
    daysAgo: 3,
  },

  // Day 2 ago (5 leads)
  {
    customerName: "Kunal Oak",
    mobile: "9820001023",
    city: "Nagpur",
    serviceName: "Service 2",
    description: "Showroom glass facade cleaning and signage LED driver replacement.",
    daysAgo: 2,
  },
  {
    customerName: "Shruti Mane",
    mobile: "9820001024",
    city: "Nashik",
    serviceName: "Service 3",
    description: "Winery facility cold-chain backup power and automation panel upgrade.",
    daysAgo: 2,
  },
  {
    customerName: "Yashwant Salunkhe",
    mobile: "9820001025",
    city: "Mumbai",
    serviceName: "Service 1",
    description: "Terrace waterproofing and drainage slope repair in Dadar West.",
    daysAgo: 2,
  },
  {
    customerName: "Aditi Patwardhan",
    mobile: "9820001026",
    city: "Pune",
    serviceName: "Service 2",
    description: "Annual HVAC & fire sprinkler testing contract for Baner tech park.",
    daysAgo: 2,
  },
  {
    customerName: "Saurabh Gaikwad",
    mobile: "9820001027",
    city: "Thane",
    serviceName: "Service 3",
    description: "Residential society STP electrical panel overhaul and automation.",
    daysAgo: 2,
  },

  // Day 1 ago (5 leads)
  {
    customerName: "Minal Kamble",
    mobile: "9820001028",
    city: "Navi Mumbai",
    serviceName: "Service 1",
    description: "Carpentry repair, wardrobe sliding channel replacement, and lock fitting.",
    daysAgo: 1,
  },
  {
    customerName: "Tejas Kulkarni",
    mobile: "9820001029",
    city: "Nagpur",
    serviceName: "Service 2",
    description: "Cold-room compressor servicing and thermostat recalibration for pharmacy.",
    daysAgo: 1,
  },
  {
    customerName: "Gauri Tendulkar",
    mobile: "9820001030",
    city: "Nashik",
    serviceName: "Service 1",
    description: "Solar water heater descaling and roof-mount piping insulation.",
    daysAgo: 1,
  },
  {
    customerName: "Mayur Bapat",
    mobile: "9820001031",
    city: "Mumbai",
    serviceName: "Service 3",
    description: "Multi-branch retail POS power backup and surge protection rollout.",
    daysAgo: 1,
  },
  {
    customerName: "Nandini Chitale",
    mobile: "9820001032",
    city: "Pune",
    serviceName: "Service 1",
    description: "Complete home deep electrical safety audit and RCCB installation.",
    daysAgo: 1,
  },

  // Today (6 leads)
  {
    customerName: "Varun Kopardekar",
    mobile: "9820001033",
    city: "Thane",
    serviceName: "Service 2",
    description: "Commercial office carpet extraction, workstation sanitization, and HVAC check.",
    daysAgo: 0,
  },
  {
    customerName: "Pallavi Deshpande",
    mobile: "9820001034",
    city: "Navi Mumbai",
    serviceName: "Service 3",
    description: "Logistics hub CCTV perimeter coverage and automated gate wiring.",
    daysAgo: 0,
  },
  {
    customerName: "Devendra Solanki",
    mobile: "9820001035",
    city: "Nagpur",
    serviceName: "Service 1",
    description: "Submersible borewell pump rewinding and starter panel replacement.",
    daysAgo: 0,
  },
  {
    customerName: "Swati Tambe",
    mobile: "9820001036",
    city: "Nashik",
    serviceName: "Service 2",
    description: "Factory canteen ventilation fan balancing and grease trap servicing.",
    daysAgo: 0,
  },
  {
    customerName: "Chinmay Ranade",
    mobile: "9820001037",
    city: "Mumbai",
    serviceName: "Service 1",
    description: "False ceiling LED cove lighting repair and dimmer switch installation.",
    daysAgo: 0,
  },
  {
    customerName: "Bhavna Karkare",
    mobile: "9820001038",
    city: "Pune",
    serviceName: "Service 3",
    description: "Campus-wide solar inverter monitoring and LT switchgear maintenance.",
    daysAgo: 0,
  },
];

async function main() {
  await connectDB();
  await seedDatabase();

  const services = await Service.find({}).lean();
  const serviceMap = new Map<string, Types.ObjectId>();
  for (const s of services) {
    serviceMap.set(s.name, s._id);
    if (s.code) serviceMap.set(s.code, s._id);
  }

  let existingTotal = await Lead.countDocuments({});
  let insertedCount = 0;
  let skippedExisting = 0;
  let allocatedNow = 0;
  let pendingNow = 0;

  for (const item of SYNTHETIC_ENQUIRIES) {
    const serviceId = serviceMap.get(item.serviceName);
    if (!serviceId) continue;

    // Idempotent check: never insert duplicate mobile + serviceId
    const existing = await Lead.findOne({ mobile: item.mobile, serviceId });
    if (existing) {
      skippedExisting += 1;
      continue;
    }

    existingTotal += 1;
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - item.daysAgo);
    createdAt.setHours(9 + (insertedCount % 9), (insertedCount * 7) % 60, 0, 0);

    const lead = await Lead.create({
      referenceId: `PRW-${1000 + existingTotal}`,
      customerName: item.customerName,
      mobile: item.mobile,
      city: item.city,
      serviceId,
      description: item.description,
      allocationStatus: "pending",
      leadStatus: "New",
      isSample: true,
      createdAt,
    });

    insertedCount += 1;
    const res = await allocateLead(lead._id.toString());
    if (res.allocationStatus === "allocated") {
      allocatedNow += 1;
    } else {
      pendingNow += 1;
    }
  }

  // Summary directly from MongoDB Atlas
  const [totalLeads, totalAllocated, totalPending, providers, totalAssignments] =
    await Promise.all([
      Lead.countDocuments({}),
      Lead.countDocuments({ allocationStatus: "allocated" }),
      Lead.countDocuments({ allocationStatus: "pending" }),
      Provider.find({}).sort({ providerName: 1 }).lean(),
      LeadAssignment.countDocuments({}),
    ]);

  const assignmentCounts = await LeadAssignment.aggregate<{
    _id: unknown;
    count: number;
  }>([{ $group: { _id: "$providerId", count: { $sum: 1 } } }]);
  const assignmentByProv = new Map(
    assignmentCounts.map((a) => [String(a._id), a.count])
  );

  console.log("=== DATABASE POPULATION COMPLETE ===");
  console.log({
    insertedCount,
    skippedExisting,
    allocatedNow,
    pendingNow,
    totalsInAtlas: {
      totalLeads,
      totalAllocated,
      totalPending,
      totalAssignments,
    },
    providerStats: providers.map((p) => ({
      providerName: p.providerName,
      monthlyLeadCount: p.monthlyLeadCount,
      actualAssignments: assignmentByProv.get(p._id.toString()) || 0,
      remainingQuota: Math.max(0, p.monthlyQuota - p.monthlyLeadCount),
      monthlyQuota: p.monthlyQuota,
      isActive: p.isActive,
    })),
  });

  process.exit(0);
}

main().catch((err) => {
  console.error("Population script failed:", err);
  process.exit(1);
});
