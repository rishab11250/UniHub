const mongoose = require("mongoose");
const path = require("path");

// Resolve node_modules
module.paths.push(path.join(__dirname, "../../node_modules"));

const DB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/unihub_test";

const DEMO_RESOURCES = [
  // Laptops & Computing
  {
    name: "MacBook Pro 16\" M3 Max Studio Workstation",
    category: "Laptops",
    description: "High-performance Apple Silicon workstation with 64GB unified memory, 1TB SSD, and liquid retina XDR display for advanced deep learning and 3D rendering.",
    totalQuantity: 8,
    status: "active",
    location: { building: "Engineering Hall", floor: "3", room: "302" },
    images: ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800&auto=format&fit=crop&q=80"],
    instructions: "Must remain in protective sleeve during transport. MagSafe charger and USB-C dongle bundle must be checked back in together.",
  },
  {
    name: "Dell XPS 15 Developer Edition",
    category: "Laptops",
    description: "Intel Core i9 14-core mobile development laptop with 32GB DDR5 RAM, NVIDIA RTX 4060 GPU, and dual-boot Ubuntu Linux / Windows 11.",
    totalQuantity: 10,
    status: "active",
    location: { building: "Computer Science Building", floor: "1", room: "108" },
    images: ["https://images.unsplash.com/photo-1593642632823-8f785ba67e45?w=800&auto=format&fit=crop&q=80"],
    instructions: "Return with full battery charge. Do not repartition hard drives without explicit lab supervisor approval.",
  },
  {
    name: "Lenovo ThinkPad P16 Mobile AI Workstation",
    category: "Laptops",
    description: "Ruggedized ISV-certified mobile workstation with Intel Xeon architecture, ECC memory, and dedicated tensor cores for scientific simulations.",
    totalQuantity: 6,
    status: "active",
    location: { building: "Data Science Wing", floor: "4", room: "415" },
    images: ["https://images.unsplash.com/photo-1588872657578-7efd1f1555ed?w=800&auto=format&fit=crop&q=80"],
    instructions: "Includes 230W power brick and security lock cable. Report any keyboard or trackpoint anomalies upon return.",
  },

  // Projectors & Audio-Visual
  {
    name: "Epson PowerLite Laser Conference Projector",
    category: "Projectors",
    description: "6,000-lumen WUXGA 3LCD laser projector featuring wireless casting, 4K enhancement technology, and HDMI 2.1 connectivity for symposium halls.",
    totalQuantity: 4,
    status: "active",
    location: { building: "Main Academic Auditorium", floor: "1", room: "101" },
    images: ["https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80"],
    instructions: "Allow 5-minute cooldown before unplugging power cable. Store lens cap immediately after powering down.",
  },
  {
    name: "Sony 4K Ultra-Short-Throw Laser Display",
    category: "Projectors",
    description: "High-contrast HDR laser projector capable of projecting 120-inch diagonal 4K imagery from just 8 inches away from projection surfaces.",
    totalQuantity: 3,
    status: "active",
    location: { building: "Media Commons", floor: "2", room: "205" },
    images: ["https://images.unsplash.com/photo-1461151304267-38535e780c79?w=800&auto=format&fit=crop&q=80"],
    instructions: "Keep intake fans dust-free. Return optical HDMI cable and remote control in foam-lined flight case.",
  },

  // Cameras & Media Equipment
  {
    name: "Sony FX3 Cinema Camera Production Kit",
    category: "Cameras",
    description: "Full-frame cinema line 4K 120p camera with XLR audio handle, 24-70mm f/2.8 GM lens, dual CFexpress cards, and DJI RS3 Pro gimbal.",
    totalQuantity: 5,
    status: "active",
    location: { building: "Media Arts Studio", floor: "1", room: "104" },
    images: ["https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=800&auto=format&fit=crop&q=80"],
    instructions: "Keep lens caps on when swapping optics. Sensor cleaning must only be performed by technical staff.",
  },
  {
    name: "Canon EOS R5 C Filmmaker Bundle",
    category: "Cameras",
    description: "8K 60p full-frame mirrorless hybrid cinema camera with active cooling, RF 50mm f/1.2 lens, and Atomos Ninja V+ external monitor.",
    totalQuantity: 4,
    status: "active",
    location: { building: "Film & Television Wing", floor: "2", room: "202" },
    images: ["https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=800&auto=format&fit=crop&q=80"],
    instructions: "Internal fan vent must not be obstructed during 8K RAW recording sessions.",
  },

  // Laboratory Equipment
  {
    name: "Keysight 4-Channel Digital Storage Oscilloscope",
    category: "Lab Equipment",
    description: "1 GHz bandwidth oscilloscope with 5 GSa/s sampling rate, 16 digital MSO channels, and integrated arbitrary waveform generator.",
    totalQuantity: 6,
    status: "active",
    location: { building: "Electrical Engineering Lab", floor: "2", room: "210" },
    images: ["https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80"],
    instructions: "Verify voltage attenuation before probing live circuits. Ground clips must be attached before high-frequency measurements.",
  },
  {
    name: "Formlabs Form 3+ SLA Precision 3D Printer",
    category: "Lab Equipment",
    description: "Industrial desktop stereolithography (SLA) resin printer featuring 25-micron laser spot size for biomedical and aerospace modeling.",
    totalQuantity: 4,
    status: "active",
    location: { building: "Rapid Prototyping Workshop", floor: "1", room: "101" },
    images: [],
    instructions: "Nitrile gloves required when handling uncured resin tanks and alcohol wash chambers.",
  },

  // Meeting Rooms & Collaboration Facilities
  {
    name: "Ada Lovelace Executive Seminar Hall",
    category: "Meeting Rooms",
    description: "Smart presentation auditorium with acoustic treatment, dual 85-inch digital whiteboards, Shure ceiling mic array, and 45-seat tiered seating.",
    totalQuantity: 1,
    status: "active",
    location: { building: "Academic Complex", floor: "4", room: "401" },
    images: ["https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&auto=format&fit=crop&q=80"],
    instructions: "Turn off AV rack master switch when concluding. Erase digital whiteboards after use.",
  },
  {
    name: "Alan Turing Interactive Collaboration Lab",
    category: "Meeting Rooms",
    description: "Modular think-tank room with four 65-inch breakout displays, motorized standing conference tables, and 4K Crestron video bar.",
    totalQuantity: 2,
    status: "active",
    location: { building: "Science & Innovation Tower", floor: "2", room: "204" },
    images: ["https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&auto=format&fit=crop&q=80"],
    instructions: "Return modular desks to standard circular pod arrangement before departing.",
  },

  // Sports & Recreation
  {
    name: "Intercollegiate Tournament Cricket Gear Set",
    category: "Sports Equipment",
    description: "Complete English Willow tournament cricket kit including 4 bats, protective batting pads, wicket-keeping gear, helmets, and match-grade balls.",
    totalQuantity: 6,
    status: "active",
    location: { building: "Fieldhouse Athletic Complex", floor: "1", room: "12" },
    images: [],
    instructions: "Wipe down leather pads and helmets after match play. Return in zippered wheeled duffle bag.",
  },
  {
    name: "Wilson Pro Championship Tennis Equipment Pack",
    category: "Sports Equipment",
    description: "Professional graphite tennis kit with 4 strung racquets, portable ball hopper, Wilson US Open balls, and dampeners for court practice.",
    totalQuantity: 8,
    status: "active",
    location: { building: "Sports Pavilion", floor: "1", room: "5" },
    images: ["https://images.unsplash.com/photo-1595435934249-5df7ed86e1c0?w=800&auto=format&fit=crop&q=80"],
    instructions: "Return dry. Report any string fraying or grip deterioration to sports desk attendant.",
  },
];

function getDatabaseNameFromUri(uri) {
  try {
    const parsed = new URL(uri);
    const dbName = parsed.pathname.replace(/^\//, "");
    return dbName || "(default)";
  } catch {
    const match = String(uri).match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/i);
    return match && match[1] ? match[1] : "(default)";
  }
}

const args = new Set(process.argv.slice(2));
const hasConfirm = args.has("--confirm");
const isReset = args.has("--reset");
const isListSuspect = args.has("--list-suspect");

async function listSuspectRecords(db) {
  const suspectRegex = /phase|test|race condition|p4-|concurrent protection|dummy|asdf|ultra-hd/i;

  const allResources = await db
    .collection("resources")
    .find({}, { projection: { _id: 1, name: 1, createdAt: 1 } })
    .toArray();

  const nameCounts = new Map();
  for (const r of allResources) {
    const key = (r.name || "").trim().toLowerCase();
    nameCounts.set(key, (nameCounts.get(key) || 0) + 1);
  }

  const suspectResources = allResources.filter((r) => {
    const name = r.name || "";
    const isDup = (nameCounts.get(name.trim().toLowerCase()) || 0) > 1;
    return suspectRegex.test(name) || isDup;
  });

  const suspectBookings = await db
    .collection("bookings")
    .find(
      {
        $or: [
          { bookingCode: { $regex: suspectRegex } },
          { purpose: { $regex: suspectRegex } },
          { studentName: { $regex: suspectRegex } },
          { studentEmail: { $regex: suspectRegex } },
        ],
      },
      { projection: { _id: 1, bookingCode: 1, purpose: 1, createdAt: 1 } }
    )
    .toArray();

  console.log(`\nSuspect resources (${suspectResources.length}):`);
  for (const r of suspectResources) {
    console.log(`  - _id: ${r._id} | name: "${r.name}" | createdAt: ${r.createdAt || "n/a"}`);
  }

  console.log(`\nSuspect bookings (${suspectBookings.length}):`);
  for (const b of suspectBookings) {
    console.log(`  - _id: ${b._id} | code: "${b.bookingCode}" | createdAt: ${b.createdAt || "n/a"}`);
  }
}

async function resetSeededRecords(db) {
  const seededBookings = await db
    .collection("bookings")
    .find({ seeded: true }, { projection: { _id: 1 } })
    .toArray();
  const seededBookingIds = seededBookings.map((b) => b._id);

  const delLogs = await db.collection("activitylogs").deleteMany({
    $or: [{ seeded: true }, { bookingId: { $in: seededBookingIds } }],
  });
  const delBookings = await db.collection("bookings").deleteMany({ seeded: true });
  const delResources = await db.collection("resources").deleteMany({ seeded: true });

  console.log(
    `Reset complete (seeded=true only): removed ${delResources.deletedCount} resources, ${delBookings.deletedCount} bookings, ${delLogs.deletedCount} activity logs.`
  );
}

async function seed() {
  const targetDbName = getDatabaseNameFromUri(DB_URI);
  console.log(`Target database: ${targetDbName}`);

  if (isListSuspect) {
    await mongoose.connect(DB_URI);
    await listSuspectRecords(mongoose.connection.db);
    await mongoose.disconnect();
    return;
  }

  if (isReset) {
    if (!hasConfirm) {
      console.error(
        `Refusing to reset seeded records without --confirm.\n` +
          `Would delete ONLY documents with seeded: true from resources, bookings, and activitylogs in database "${targetDbName}".\n` +
          `Re-run with: node src/scripts/seed-demo.js --reset --confirm`
      );
      process.exit(1);
    }
    await mongoose.connect(DB_URI);
    const db = mongoose.connection.db;
    console.log(`Connected to database: ${db.databaseName}`);
    await resetSeededRecords(db);
    await mongoose.disconnect();
    return;
  }

  if (!hasConfirm) {
    console.error(
      `Refusing to seed without --confirm.\n` +
        `Would upsert ${DEMO_RESOURCES.length} realistic campus resources and 7 demo bookings (all statuses + 1 overdue, flagged seeded: true) into database "${targetDbName}".\n` +
        `Re-run with: node src/scripts/seed-demo.js --confirm`
    );
    process.exit(1);
  }

  await mongoose.connect(DB_URI);
  const db = mongoose.connection.db;
  console.log(`Connected to database: ${db.databaseName}`);

  console.log("1. Upserting realistic campus resources (seeded: true)...");
  const resourceMap = new Map();

  for (const resData of DEMO_RESOURCES) {
    const filter = { name: resData.name };
    const update = {
      $set: {
        ...resData,
        seeded: true,
        maintenanceQuantity: 0,
        damagedQuantity: 0,
        missingQuantity: 0,
        updatedAt: new Date(),
      },
      $setOnInsert: {
        createdAt: new Date(),
      },
    };

    const result = await db.collection("resources").findOneAndUpdate(
      filter,
      update,
      { upsert: true, returnDocument: "after" }
    );

    const doc = result.value || result;
    resourceMap.set(resData.name, doc._id);
    console.log(` [✓] Resource: ${resData.name} (${resData.category})`);
  }

  console.log("2. Seeding realistic student demonstration reservations (seeded: true)...");
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;

  const macId = resourceMap.get("MacBook Pro 16\" M3 Max Studio Workstation");
  const sonyId = resourceMap.get("Sony FX3 Cinema Camera Production Kit");
  const oscId = resourceMap.get("Keysight 4-Channel Digital Storage Oscilloscope");
  const hallId = resourceMap.get("Ada Lovelace Executive Seminar Hall");
  const epsonId = resourceMap.get("Epson PowerLite Laser Conference Projector");
  const dellId = resourceMap.get("Dell XPS 15 Developer Edition");
  const cricketId = resourceMap.get("Intercollegiate Tournament Cricket Gear Set");

  const DEMO_BOOKINGS = [
    // 1. Pending Request
    {
      bookingCode: "UB-20261124-M9K2P",
      resourceId: macId,
      studentName: "Alex Morgan",
      studentEmail: "alex.morgan@university.edu",
      studentId: "STU-2024-0412",
      department: "Computer Science",
      purpose: "Neural network training and parallel CUDA simulation for senior honors thesis.",
      quantity: 1,
      startAt: new Date(now.getTime() + 1 * dayMs),
      endAt: new Date(now.getTime() + 3 * dayMs),
      status: "pending",
      managerNotes: "",
      seeded: true,
      createdAt: new Date(now.getTime() - 2 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 2 * 3600 * 1000),
    },

    // 2. Approved Reservation
    {
      bookingCode: "UB-20261124-C8F1L",
      resourceId: sonyId,
      studentName: "Liam Chen",
      studentEmail: "liam.chen@university.edu",
      studentId: "STU-2024-1142",
      department: "Media Arts & Design",
      purpose: "Filming campus documentary on renewable energy initiatives.",
      quantity: 1,
      startAt: new Date(now.getTime() + 12 * 3600 * 1000),
      endAt: new Date(now.getTime() + 36 * 3600 * 1000),
      status: "approved",
      approvedAt: new Date(now.getTime() - 4 * 3600 * 1000),
      managerNotes: "Approved. Battery pack and 128GB SD card reserved at checkout desk.",
      seeded: true,
      createdAt: new Date(now.getTime() - 8 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 4 * 3600 * 1000),
    },

    // 3. Currently Issued Active Checkout
    {
      bookingCode: "UB-20261123-J3W8Q",
      resourceId: oscId,
      studentName: "Priya Sharma",
      studentEmail: "priya.sharma@university.edu",
      studentId: "STU-2024-0891",
      department: "Electrical Engineering",
      purpose: "High-frequency signal integrity testing for capstone satellite transceiver.",
      quantity: 1,
      startAt: new Date(now.getTime() - 4 * 3600 * 1000),
      endAt: new Date(now.getTime() + 20 * 3600 * 1000),
      status: "issued",
      approvedAt: new Date(now.getTime() - 8 * 3600 * 1000),
      issuedAt: new Date(now.getTime() - 4 * 3600 * 1000),
      managerNotes: "Checked out with 4 passive probes and BNC cable set.",
      seeded: true,
      createdAt: new Date(now.getTime() - 10 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 4 * 3600 * 1000),
    },

    // 4. Overdue Issued Checkout (past endAt)
    {
      bookingCode: "UB-20261121-R7T4X",
      resourceId: epsonId,
      studentName: "Marcus Vance",
      studentEmail: "marcus.vance@university.edu",
      studentId: "STU-2024-0329",
      department: "Mechanical Engineering",
      purpose: "Design review presentation for SAE student formula race car chassis.",
      quantity: 1,
      startAt: new Date(now.getTime() - 48 * 3600 * 1000),
      endAt: new Date(now.getTime() - 12 * 3600 * 1000),
      status: "issued",
      approvedAt: new Date(now.getTime() - 50 * 3600 * 1000),
      issuedAt: new Date(now.getTime() - 48 * 3600 * 1000),
      managerNotes: "Courtesy reminder email sent to student for prompt return.",
      seeded: true,
      createdAt: new Date(now.getTime() - 52 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 12 * 3600 * 1000),
    },

    // 5. Returned (Completed) Booking
    {
      bookingCode: "UB-20261120-K2N5Z",
      resourceId: hallId,
      studentName: "Elena Rostova",
      studentEmail: "elena.rostova@university.edu",
      studentId: "STU-2024-0754",
      department: "Physics & Materials",
      purpose: "Quantum computing guest speaker colloquium and student Q&A session.",
      quantity: 1,
      startAt: new Date(now.getTime() - 72 * 3600 * 1000),
      endAt: new Date(now.getTime() - 68 * 3600 * 1000),
      status: "returned",
      approvedAt: new Date(now.getTime() - 80 * 3600 * 1000),
      issuedAt: new Date(now.getTime() - 72 * 3600 * 1000),
      returnedAt: new Date(now.getTime() - 68 * 3600 * 1000),
      returnCondition: "good",
      managerNotes: "Auditorium returned clean with all AV equipment restored to default state.",
      seeded: true,
      createdAt: new Date(now.getTime() - 85 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 68 * 3600 * 1000),
    },

    // 6. Rejected Booking
    {
      bookingCode: "UB-20261122-P4V9W",
      resourceId: dellId,
      studentName: "Noah Patel",
      studentEmail: "noah.patel@university.edu",
      studentId: "STU-2024-0518",
      department: "Information Technology",
      purpose: "Off-campus hackathon weekend prototyping.",
      quantity: 3,
      startAt: new Date(now.getTime() + 4 * dayMs),
      endAt: new Date(now.getTime() + 6 * dayMs),
      status: "rejected",
      managerNotes: "Off-campus multi-unit laptop checkout requires department chair sign-off.",
      seeded: true,
      createdAt: new Date(now.getTime() - 26 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 20 * 3600 * 1000),
    },

    // 7. Cancelled Booking
    {
      bookingCode: "UB-20261123-D6H3Q",
      resourceId: cricketId,
      studentName: "Rohan Kulkarni",
      studentEmail: "rohan.kulkarni@university.edu",
      studentId: "STU-2024-0633",
      department: "Civil Engineering",
      purpose: "Inter-departmental weekend cricket practice match.",
      quantity: 1,
      startAt: new Date(now.getTime() + 2 * dayMs),
      endAt: new Date(now.getTime() + 2 * dayMs + 4 * 3600 * 1000),
      status: "cancelled",
      managerNotes: "Cancelled by student due to rescheduled fixture.",
      seeded: true,
      createdAt: new Date(now.getTime() - 18 * 3600 * 1000),
      updatedAt: new Date(now.getTime() - 14 * 3600 * 1000),
    },
  ];

  for (const bData of DEMO_BOOKINGS) {
    if (!bData.resourceId) continue;
    const res = await db.collection("bookings").findOneAndUpdate(
      { bookingCode: bData.bookingCode },
      { $set: bData },
      { upsert: true, returnDocument: "after" }
    );
    const bookingDoc = res.value || res;
    if (bookingDoc?._id) {
      const actionMap = {
        pending: "submitted",
        approved: "approved",
        issued: "issued",
        returned: "returned",
        rejected: "rejected",
        cancelled: "cancelled",
      };
      const action = actionMap[bData.status] || "submitted";
      await db.collection("activitylogs").updateOne(
        { bookingId: bookingDoc._id, action },
        {
          $set: {
            bookingId: bookingDoc._id,
            action,
            description: `Demo reservation ${bData.bookingCode} (${action}) for ${bData.studentName}.`,
            actor: {
              role: action === "submitted" || action === "cancelled" ? "student" : "manager",
              name: bData.studentName,
              email: bData.studentEmail,
            },
            seeded: true,
            createdAt: bData.updatedAt,
            updatedAt: bData.updatedAt,
          },
        },
        { upsert: true }
      );
    }
    console.log(` [✓] Booking: ${bData.bookingCode} (${bData.status}) — ${bData.studentName}`);
  }

  console.log("\nDemonstration seed completed successfully!");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
