import path from "node:path";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
import { Prisma, PrismaClient, type EventCategory } from "@prisma/client";

dotenv.config({ path: path.resolve(process.cwd(), "../../.env") });
dotenv.config();

const prisma = new PrismaClient();

interface SeedEvent {
  eventCode: string;
  name: string;
  description: string;
  venue: string;
  category: EventCategory;
  daysFromNow: number;
  hourUtc: number;
  ticketPrice: string;
  totalSeats: number;
  imageUrl: string;
}

const CURATED_EVENTS: SeedEvent[] = [
  {
    eventCode: "NOC-BERLIN-2701",
    name: "Klangwerk: Sub-Bass & Strings",
    description:
      "An intimate spatial-audio convergence pairing a 24-piece contemporary string ensemble with analog modular synthesis inside Berlin's cavernous former power station.",
    venue: "Kraftwerk Berlin, Köpenicker Str.",
    category: "Concert",
    daysFromNow: 18,
    hourUtc: 20,
    ticketPrice: "85.00",
    totalSeats: 320,
    imageUrl:
      "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-LONDON-2702",
    name: "Design Systems After Dark",
    description:
      "A single-track evening symposium for principal designers and front-end architects exploring typographic precision, dark-mode telemetry, and motion engineering.",
    venue: "Barbican Centre, Silk Street, London",
    category: "Conference",
    daysFromNow: 24,
    hourUtc: 18,
    ticketPrice: "145.00",
    totalSeats: 240,
    imageUrl:
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-PARIS-2703",
    name: "The Glass Menagerie — Midnight Staging",
    description:
      "A stark, architectural reimagining of the modern classic staged in-the-round with live cello accompaniment and minimalist sculptural lighting.",
    venue: "Théâtre du Châtelet, Paris",
    category: "Theatre",
    daysFromNow: 31,
    hourUtc: 21,
    ticketPrice: "110.00",
    totalSeats: 180,
    imageUrl:
      "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-TOKYO-2704",
    name: "Nocturne Grand Prix — Floodlit Finals",
    description:
      "High-velocity night track cycling and endurance sprints under stadium floodlights, featuring international podium contenders and trackside hospitality.",
    venue: "Ariake Velodrome, Tokyo",
    category: "Sports",
    daysFromNow: 39,
    hourUtc: 11,
    ticketPrice: "95.00",
    totalSeats: 500,
    imageUrl:
      "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-NYC-2705",
    name: "Monolith: Brutalist Light Installation",
    description:
      "A nocturnal walkthrough of synchronized laser monoliths, atmospheric haze, and generative acoustic architecture in an industrial Brooklyn warehouse.",
    venue: "Brooklyn Navy Yard, Building 77, NYC",
    category: "Exhibition",
    daysFromNow: 12,
    hourUtc: 23,
    ticketPrice: "48.00",
    totalSeats: 150,
    imageUrl:
      "https://images.unsplash.com/photo-1518998053901-5348d3961a04?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-ZURICH-2706",
    name: "Analog Synth & Sound Design Lab",
    description:
      "Hands-on late-evening masterclass covering patch-bay routing, tape delay feedback loops, and live mastering with boutique hardware engineers.",
    venue: "Rote Fabrik, Zurich",
    category: "Workshop",
    daysFromNow: 45,
    hourUtc: 17,
    ticketPrice: "175.00",
    totalSeats: 40,
    imageUrl:
      "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-SOLO-2707",
    name: "Velvet Frequencies: Solo Piano & Tape",
    description:
      "An intimate acoustic recital blending prepared grand piano textures with magnetic tape loops under candlelight and directional spots.",
    venue: "Elbphilharmonie Kleiner Saal, Hamburg",
    category: "Concert",
    daysFromNow: 52,
    hourUtc: 19,
    ticketPrice: "130.00",
    totalSeats: 120,
    imageUrl:
      "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1400&q=85",
  },
  {
    eventCode: "NOC-ENG-2708",
    name: "Distributed Systems Summit 2027",
    description:
      "Deep-dive engineering summit on consensus protocols, transactional databases, and resilient infrastructure at global scale.",
    venue: "Tobacco Dock, London",
    category: "Conference",
    daysFromNow: 64,
    hourUtc: 9,
    ticketPrice: "260.00",
    totalSeats: 420,
    imageUrl:
      "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1400&q=85",
  },
];

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const adminName = process.env.SEED_ADMIN_NAME?.trim() || "Nocturne Curator";

  if (!adminEmail || !adminPassword) {
    throw new Error(
      "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be provided in the environment to seed the initial admin account.",
    );
  }

  const saltRounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);
  const passwordHash = await bcrypt.hash(adminPassword, saltRounds);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: adminName,
      role: "ADMIN",
    },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
  });

  for (const evt of CURATED_EVENTS) {
    const dateTime = new Date(Date.now() + evt.daysFromNow * 24 * 60 * 60 * 1000);
    dateTime.setUTCHours(evt.hourUtc, 0, 0, 0);

    await prisma.event.upsert({
      where: { eventCode: evt.eventCode },
      update: {
        name: evt.name,
        description: evt.description,
        venue: evt.venue,
        category: evt.category,
        dateTime,
        ticketPrice: new Prisma.Decimal(evt.ticketPrice),
        imageUrl: evt.imageUrl,
      },
      create: {
        eventCode: evt.eventCode,
        name: evt.name,
        description: evt.description,
        venue: evt.venue,
        category: evt.category,
        dateTime,
        ticketPrice: new Prisma.Decimal(evt.ticketPrice),
        totalSeats: evt.totalSeats,
        availableSeats: evt.totalSeats,
        imageUrl: evt.imageUrl,
      },
    });
  }

  console.log(`Seeded admin (${adminEmail}) and ${CURATED_EVENTS.length} curated Nocturne events.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
