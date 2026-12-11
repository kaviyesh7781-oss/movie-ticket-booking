/* eslint-disable no-console */
import bcrypt from 'bcrypt';
import type { Prisma } from '@prisma/client';
import { prisma } from '../src/config/database';
import { calculatePrice } from '../src/utils/calculatePrice';
import { addMinutesToTime, addDaysISO, parseDateOnly, todayISO } from '../src/utils/dates';
import { buildSeatLayout } from '../src/utils/seatLayout';

const ADMIN = {
  name: 'NEXTROW Admin',
  email: 'admin@nextrow.dev',
  phone: '9000000001',
  password: 'Admin@12345',
  role: 'ADMIN' as const,
};

const CUSTOMER = {
  name: 'Demo Customer',
  email: 'user@nextrow.dev',
  phone: '9876543210',
  password: 'User@12345',
  role: 'USER' as const,
};

const CITIES = [
  { name: 'Madurai', state: 'Tamil Nadu' },
  { name: 'Chennai', state: 'Tamil Nadu' },
  { name: 'Coimbatore', state: 'Tamil Nadu' },
  { name: 'Bengaluru', state: 'Karnataka' },
];

const THEATRES_BY_CITY: Record<
  string,
  Array<{
    name: string;
    area: string;
    address: string;
    distanceKm: number;
    facilities: string[];
    screens: string[];
  }>
> = {
  Madurai: [
    {
      name: 'PVR Vishaal De Mal',
      area: 'Anna Nagar',
      address: 'Vishaal De Mal, Anna Nagar, Madurai',
      distanceKm: 2.4,
      facilities: ['M-Ticket', 'F&B', 'Recliner', 'Parking'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'INOX Madurai',
      area: 'KK Nagar',
      address: 'Apollo Towers, KK Nagar, Madurai',
      distanceKm: 4.1,
      facilities: ['Dolby Atmos', 'M-Ticket', 'F&B'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'Sri Devi Cinemas',
      area: 'Town Hall Road',
      address: 'Town Hall Road, Madurai',
      distanceKm: 1.2,
      facilities: ['F&B', 'Parking'],
      screens: ['Screen 1', 'Screen 2', 'Screen 3'],
    },
  ],
  Chennai: [
    {
      name: 'PVR VR Chennai',
      area: 'Anna Nagar',
      address: 'VR Mall, Anna Nagar, Chennai',
      distanceKm: 3.1,
      facilities: ['IMAX', 'M-Ticket', 'F&B', 'Recliner'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'Sathyam Cinemas',
      area: 'Royapettah',
      address: 'Thiru Vi Ka Road, Royapettah, Chennai',
      distanceKm: 5.8,
      facilities: ['Dolby Atmos', 'Food Court', 'Recliner'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'INOX Marina',
      area: 'Marina Beach',
      address: 'Marina Mall, Santhome, Chennai',
      distanceKm: 6.4,
      facilities: ['M-Ticket', 'Parking'],
      screens: ['Screen 1', 'Screen 2'],
    },
  ],
  Coimbatore: [
    {
      name: 'PVR Brookefields',
      area: 'Brookefields',
      address: 'Brookefields Mall, Dr Krishnasamy Road, Coimbatore',
      distanceKm: 2.8,
      facilities: ['M-Ticket', 'F&B', 'Parking'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'INOX Prozone',
      area: 'Peelamedu',
      address: 'Prozone Mall, Peelamedu, Coimbatore',
      distanceKm: 5.2,
      facilities: ['Dolby Atmos', 'M-Ticket', 'F&B'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'Ganga Cinemas',
      area: 'Gandhipuram',
      address: '100 Feet Road, Gandhipuram, Coimbatore',
      distanceKm: 1.9,
      facilities: ['F&B', 'Recliner'],
      screens: ['Screen 1', 'Screen 2'],
    },
  ],
  Bengaluru: [
    {
      name: 'PVR Orion',
      area: 'Rajajinagar',
      address: 'Orion Mall, Rajajinagar, Bengaluru',
      distanceKm: 2.9,
      facilities: ['M-Ticket', 'F&B', 'Recliner'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'INOX Garuda Mall',
      area: 'Magrath Road',
      address: 'Garuda Mall, Magrath Road, Bengaluru',
      distanceKm: 4.6,
      facilities: ['Dolby Atmos', 'M-Ticket', 'Parking'],
      screens: ['Screen 1', 'Screen 2'],
    },
    {
      name: 'Cinepolis Royal Meenakshi',
      area: 'Bannerghatta Road',
      address: 'Royal Meenakshi Mall, Bannerghatta Road, Bengaluru',
      distanceKm: 9.3,
      facilities: ['F&B', 'Recliner', 'Parking'],
      screens: ['Screen 1', 'Screen 2'],
    },
  ],
};

interface MovieSeed {
  slug: string;
  title: string;
  genres: string[];
  languages: string[];
  formats: string[];
  rating: number;
  votes: string;
  certificate: string;
  duration: number;
  releaseOffsetDays: number;
  director: string;
  cast: string[];
  synopsis: string;
  status: 'NOW_SHOWING' | 'COMING_SOON';
  poster: {
    colors: string[];
    glow: string;
    motif: string;
    accent: string;
    tagline: string;
  };
}

const MOVIES: MovieSeed[] = [
  {
    slug: 'neon-requiem',
    title: 'Neon Requiem',
    genres: ['Sci-Fi', 'Thriller'],
    languages: ['English', 'Hindi'],
    formats: ['2D', 'IMAX 2D'],
    rating: 8.7,
    votes: '48.2K',
    certificate: 'UA',
    duration: 128,
    releaseOffsetDays: -12,
    director: 'Ava Kessler',
    cast: ['Mira Voss', 'Daniel Cho', 'Ravi Menon'],
    synopsis:
      'A memory detective chases a ghost through the neon underbelly of a city that rewrites its own past every night.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#061226', '#0b2f5c', '#03060f'],
      glow: '#3b82f6',
      motif: 'grid',
      accent: '#7dd3fc',
      tagline: 'Every light leaves a shadow',
    },
  },
  {
    slug: 'the-last-monsoon',
    title: 'The Last Monsoon',
    genres: ['Drama', 'Romance'],
    languages: ['Hindi', 'Marathi'],
    formats: ['2D'],
    rating: 8.2,
    votes: '31.7K',
    certificate: 'U',
    duration: 132,
    releaseOffsetDays: -5,
    director: 'Ira Deshmukh',
    cast: ['Nikhil Rao', 'Anaya Iyer', 'Rukmini Kale'],
    synopsis:
      'Two strangers share one umbrella through the final rains of the season, and a city slowly learns how to say goodbye.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#052420', '#0a3f36', '#020b0a'],
      glow: '#f59e0b',
      motif: 'rain',
      accent: '#fcd34d',
      tagline: 'Some goodbyes take a season',
    },
  },
  {
    slug: 'kaala-dhanush',
    title: 'Kaala Dhanush',
    genres: ['Action', 'Thriller'],
    languages: ['Hindi', 'Tamil'],
    formats: ['2D', 'IMAX 2D'],
    rating: 8.9,
    votes: '96.4K',
    certificate: 'A',
    duration: 146,
    releaseOffsetDays: -11,
    director: 'Vikram Shetty',
    cast: ['Arjun Malhotra', 'Tara Nair', 'Kabir Shaikh'],
    synopsis:
      'A retired marksman is pulled back into the crosshairs when a ghost from his past resurfaces with a list of names.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#1a0507', '#520b12', '#0a0203'],
      glow: '#ef4444',
      motif: 'arrow',
      accent: '#fca5a5',
      tagline: 'One shot. No second chances.',
    },
  },
  {
    slug: 'orbit-7',
    title: 'Orbit 7',
    genres: ['Sci-Fi', 'Adventure'],
    languages: ['English', 'Hindi'],
    formats: ['IMAX 2D', '4DX'],
    rating: 8.4,
    votes: '19.8K',
    certificate: 'UA',
    duration: 121,
    releaseOffsetDays: -2,
    director: 'Noah Lindqvist',
    cast: ['Elena Park', 'Marcus Reed', 'Aarav Shah'],
    synopsis:
      'Seven astronauts, one failing station and a signal from the far side of the sun that should not exist.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#120a2b', '#2b1466', '#05030f'],
      glow: '#8b5cf6',
      motif: 'orbit',
      accent: '#c4b5fd',
      tagline: 'Some signals should stay lost',
    },
  },
  {
    slug: 'chai-and-chaos',
    title: 'Chai & Chaos',
    genres: ['Comedy', 'Romance'],
    languages: ['Hindi'],
    formats: ['2D'],
    rating: 7.8,
    votes: '22.3K',
    certificate: 'UA',
    duration: 118,
    releaseOffsetDays: -18,
    director: 'Sana Qureshi',
    cast: ['Rhea Kapoor', 'Vivaan Anand', 'Farah Khan'],
    synopsis:
      'A tea stall, two warring families and a wedding planner who accidentally books the same venue twice.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#2a1305', '#7a3208', '#120702'],
      glow: '#f59e0b',
      motif: 'sun',
      accent: '#fbbf24',
      tagline: 'One cup. Total havoc.',
    },
  },
  {
    slug: 'silent-frequency',
    title: 'Silent Frequency',
    genres: ['Thriller', 'Mystery'],
    languages: ['English'],
    formats: ['2D', 'Dolby Atmos'],
    rating: 8.1,
    votes: '27.9K',
    certificate: 'UA',
    duration: 109,
    releaseOffsetDays: -25,
    director: 'Jonas Meyer',
    cast: ['Clara Reid', 'Ethan Huntley', 'Nia Okafor'],
    synopsis:
      'A late-night radio host receives a call from a listener who has been dead for exactly one year.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#041a1d', '#0a3b40', '#010809'],
      glow: '#14b8a6',
      motif: 'wave',
      accent: '#5eead4',
      tagline: 'Do not answer after midnight',
    },
  },
  {
    slug: 'paper-kingdoms',
    title: 'Paper Kingdoms',
    genres: ['Animation', 'Adventure'],
    languages: ['English', 'Hindi'],
    formats: ['2D', '3D'],
    rating: 8.5,
    votes: '54.1K',
    certificate: 'U',
    duration: 102,
    releaseOffsetDays: -4,
    director: 'Maya Chen',
    cast: ['Leo Bennett', 'Suki Tanaka', 'Omar Aziz'],
    synopsis:
      'A young origami artist folds a kingdom to life, only to discover its paper citizens are folding back.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#0b1f10', '#174a25', '#030a04'],
      glow: '#22c55e',
      motif: 'paper',
      accent: '#fde047',
      tagline: 'Fold a world. Wake it up.',
    },
  },
  {
    slug: 'midnight-local',
    title: 'Midnight Local',
    genres: ['Thriller', 'Drama'],
    languages: ['Hindi', 'Marathi'],
    formats: ['2D'],
    rating: 7.9,
    votes: '16.5K',
    certificate: 'UA',
    duration: 115,
    releaseOffsetDays: -8,
    director: 'Omkar Patil',
    cast: ['Siddharth Joshi', 'Meera Gokhale', 'Faiz Ansari'],
    synopsis:
      'The last local train of the night leaves with one extra passenger, and nobody remembers them boarding.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#14061c', '#3b0c52', '#050208'],
      glow: '#a855f7',
      motif: 'train',
      accent: '#e9d5ff',
      tagline: 'The last train is never empty',
    },
  },
  {
    slug: 'sivakasi-nights',
    title: 'Sivakasi Nights',
    genres: ['Action', 'Comedy'],
    languages: ['Tamil'],
    formats: ['2D'],
    rating: 8.0,
    votes: '41.8K',
    certificate: 'UA',
    duration: 137,
    releaseOffsetDays: -7,
    director: 'Karthik Raja',
    cast: ['Vishal Kumar', 'Priya Anand', 'Soori'],
    synopsis:
      'A small-town firecracker salesman stumbles into a city gang war and decides to settle it with fireworks.',
    status: 'NOW_SHOWING',
    poster: {
      colors: ['#21070a', '#5c1216', '#0b0203'],
      glow: '#f97316',
      motif: 'sun',
      accent: '#fdba74',
      tagline: 'Light it up.',
    },
  },
  {
    slug: 'the-glass-house',
    title: 'The Glass House',
    genres: ['Drama', 'Mystery'],
    languages: ['English'],
    formats: ['2D'],
    rating: 8.3,
    votes: '12.9K',
    certificate: 'UA',
    duration: 124,
    releaseOffsetDays: 14,
    director: 'Helena Ward',
    cast: ['Iris Bell', 'Owen Marsh', 'Talia Chen'],
    synopsis:
      'Three siblings return to their childhood home and find every window showing a different year.',
    status: 'COMING_SOON',
    poster: {
      colors: ['#0a1416', '#1b3639', '#020708'],
      glow: '#38bdf8',
      motif: 'grid',
      accent: '#bae6fd',
      tagline: 'Every window shows a different year',
    },
  },
  {
    slug: 'megham',
    title: 'Megham',
    genres: ['Romance', 'Drama'],
    languages: ['Tamil'],
    formats: ['2D'],
    rating: 8.6,
    votes: '28.4K',
    certificate: 'U',
    duration: 129,
    releaseOffsetDays: 21,
    director: 'Aishwarya Raman',
    cast: ['Kavin Raj', 'Aditi Rao', 'Janani'],
    synopsis:
      'A weather reporter who has never seen rain falls for a farmer who can read the clouds.',
    status: 'COMING_SOON',
    poster: {
      colors: ['#07202c', '#12425c', '#020a0f'],
      glow: '#60a5fa',
      motif: 'rain',
      accent: '#bfdbfe',
      tagline: 'Some storms are worth waiting for',
    },
  },
  {
    slug: 'dragon-circuit',
    title: 'Dragon Circuit',
    genres: ['Action', 'Sci-Fi'],
    languages: ['English', 'Hindi'],
    formats: ['IMAX 2D', '4DX'],
    rating: 8.8,
    votes: '63.2K',
    certificate: 'UA',
    duration: 141,
    releaseOffsetDays: 31,
    director: 'Kenji Sato',
    cast: ['Jae Kim', 'Sofia Alvarez', 'Rahul Dev'],
    synopsis:
      'Street racers in a flooded megacity discover their engines are powered by something alive.',
    status: 'COMING_SOON',
    poster: {
      colors: ['#170621', '#3d0b52', '#06010a'],
      glow: '#d946ef',
      motif: 'orbit',
      accent: '#f0abfc',
      tagline: 'The city is the track',
    },
  },
];

const SLOTS = ['10:00', '13:15', '16:30', '19:45', '22:15'];

function moneyLabel(paise: number): string {
  return `₹${(paise / 100).toFixed(0)}`;
}

async function clearDatabase() {
  await prisma.payment.deleteMany();
  await prisma.bookingSeat.deleteMany();
  await prisma.showSeat.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.show.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.screen.deleteMany();
  await prisma.theatre.deleteMany();
  await prisma.city.deleteMany();
  await prisma.movie.deleteMany();
  await prisma.user.deleteMany();
}

async function main() {
  console.log('Seeding NEXTROW development data...');
  await clearDatabase();

  const [adminPasswordHash, customerPasswordHash] = await Promise.all([
    bcrypt.hash(ADMIN.password, 12),
    bcrypt.hash(CUSTOMER.password, 12),
  ]);

  const admin = await prisma.user.create({
    data: {
      name: ADMIN.name,
      email: ADMIN.email,
      phone: ADMIN.phone,
      passwordHash: adminPasswordHash,
      role: ADMIN.role,
    },
  });
  const customer = await prisma.user.create({
    data: {
      name: CUSTOMER.name,
      email: CUSTOMER.email,
      phone: CUSTOMER.phone,
      passwordHash: customerPasswordHash,
      role: CUSTOMER.role,
    },
  });

  const today = todayISO();

  const cityRecords = new Map<string, number>();
  for (const city of CITIES) {
    const created = await prisma.city.create({ data: city });
    cityRecords.set(city.name, created.id);
  }
  console.log(`Created ${cityRecords.size} cities`);

  const movieRecords: Array<{ id: number; title: string; duration: number; status: string }> = [];
  for (const movie of MOVIES) {
    const releaseDate = parseDateOnly(addDaysISO(today, movie.releaseOffsetDays));
    const created = await prisma.movie.create({
      data: {
        title: movie.title,
        description: movie.synopsis,
        posterUrl: `https://picsum.photos/seed/${movie.slug}-poster/600/900`,
        bannerUrl: `https://picsum.photos/seed/${movie.slug}-banner/1600/700`,
        posterTheme: movie.poster as unknown as Prisma.InputJsonValue,
        language: movie.languages,
        genre: movie.genres,
        formats: movie.formats,
        duration: movie.duration,
        rating: movie.rating,
        votes: movie.votes,
        releaseDate,
        certification: movie.certificate,
        director: movie.director,
        cast: movie.cast,
        status: movie.status,
      },
    });
    movieRecords.push({
      id: created.id,
      title: created.title,
      duration: created.duration,
      status: created.status,
    });
  }
  console.log(`Created ${movieRecords.length} movies`);

  const screensByTheatre: Array<{
    theatreId: number;
    screenId: number;
    theatreIndex: number;
    cityName: string;
    seatIds: number[];
  }> = [];
  let theatreCount = 0;

  for (const city of CITIES) {
    const cityTheatres = THEATRES_BY_CITY[city.name];
    for (let theatreIndex = 0; theatreIndex < cityTheatres.length; theatreIndex += 1) {
      const seed = cityTheatres[theatreIndex];
      const theatre = await prisma.theatre.create({
        data: {
          name: seed.name,
          address: seed.address,
          area: seed.area,
          distanceKm: seed.distanceKm,
          cityId: cityRecords.get(city.name)!,
          facilities: seed.facilities,
          totalScreens: seed.screens.length,
        },
      });
      theatreCount += 1;

      for (const screenName of seed.screens) {
        const screen = await prisma.screen.create({
          data: {
            theatreId: theatre.id,
            screenName,
            totalSeats: 96,
          },
        });
        const layout = buildSeatLayout(96);
        await prisma.seat.createMany({
          data: layout.map((seat) => ({ screenId: screen.id, ...seat })),
        });
        const seats = await prisma.seat.findMany({
          where: { screenId: screen.id },
          select: { id: true },
          orderBy: [{ rowLabel: 'asc' }, { seatNumber: 'asc' }],
        });
        screensByTheatre.push({
          theatreId: theatre.id,
          screenId: screen.id,
          theatreIndex,
          cityName: city.name,
          seatIds: seats.map((seat) => seat.id),
        });
      }
    }
  }
  console.log(`Created ${theatreCount} theatres with screens and seats`);

  const nowShowing = movieRecords.filter((movie) => movie.status === 'NOW_SHOWING');
  const showRows: Array<{
    movieId: number;
    movieDuration: number;
    theatreId: number;
    screenId: number;
    showDate: Date;
    startTime: string;
    silverPrice: number;
    goldPrice: number;
    platinumPrice: number;
  }> = [];

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  for (let dayOffset = 0; dayOffset < 6; dayOffset += 1) {
    const showDateISO = addDaysISO(today, dayOffset);
    const showDate = parseDateOnly(showDateISO);
    const weekend = [0, 6].includes(new Date(`${showDateISO}T00:00:00.000Z`).getUTCDay());
    // Today only has the slots that have not started yet. Assigning titles by a
    // running index (instead of a fixed rotation) maximises coverage so the
    // remaining today shows include as many now-showing titles as possible.
    let dayZeroIndex = 0;

    for (let screenIndex = 0; screenIndex < screensByTheatre.length; screenIndex += 1) {
      const screen = screensByTheatre[screenIndex];
      const base = 14000 + screen.theatreIndex * 1000 + (weekend ? 2000 : 0);

      // Each screen runs three of the now-showing titles per day, rotating so
      // every movie appears across several theatres and every theatre has a
      // spread of start times.
      for (let slotIndex = 0; slotIndex < 3; slotIndex += 1) {
        const timeIndex = (screenIndex + slotIndex + dayOffset) % SLOTS.length;
        const startTime = SLOTS[timeIndex];
        const [hours, minutes] = startTime.split(':').map(Number);
        if (dayOffset === 0 && hours * 60 + minutes <= nowMinutes + 30) continue;

        const movie =
          dayOffset === 0
            ? nowShowing[dayZeroIndex++ % nowShowing.length]
            : nowShowing[(screenIndex * 3 + slotIndex + dayOffset * 2) % nowShowing.length];
        showRows.push({
          movieId: movie.id,
          movieDuration: movie.duration,
          theatreId: screen.theatreId,
          screenId: screen.screenId,
          showDate,
          startTime,
          silverPrice: base,
          goldPrice: base + 4000,
          platinumPrice: base + 13000,
        });
      }
    }
  }

  const createdShows: Array<{ id: number; seatIds: number[]; theatreId: number }> = [];
  for (const row of showRows) {
    const show = await prisma.show.create({
      data: {
        movieId: row.movieId,
        theatreId: row.theatreId,
        screenId: row.screenId,
        showDate: row.showDate,
        startTime: row.startTime,
        endTime: addMinutesToTime(row.startTime, row.movieDuration),
        silverPrice: row.silverPrice,
        goldPrice: row.goldPrice,
        platinumPrice: row.platinumPrice,
      },
    });
    const screen = screensByTheatre.find((entry) => entry.screenId === row.screenId)!;
    createdShows.push({ id: show.id, seatIds: screen.seatIds, theatreId: row.theatreId });
  }
  console.log(`Created ${createdShows.length} shows`);

  const showSeatRows: Array<{ showId: number; seatId: number }> = [];
  for (const show of createdShows) {
    for (const seatId of show.seatIds) {
      showSeatRows.push({ showId: show.id, seatId });
    }
  }
  for (let i = 0; i < showSeatRows.length; i += 5000) {
    await prisma.showSeat.createMany({ data: showSeatRows.slice(i, i + 5000) });
  }
  console.log(`Created ${showSeatRows.length} show seats`);

  // A few confirmed sample bookings make the seat map and admin views realistic.
  const sampleShows = createdShows.slice(0, 3);
  for (let index = 0; index < sampleShows.length; index += 1) {
    const sample = sampleShows[index];
    const show = await prisma.show.findUniqueOrThrow({ where: { id: sample.id } });
    const showSeats = await prisma.showSeat.findMany({
      where: { showId: sample.id },
      include: { seat: true },
      orderBy: [{ seat: { rowLabel: 'asc' } }, { seat: { seatNumber: 'asc' } }],
      take: 2,
    });
    const categoryPrice: Record<string, number> = {
      SILVER: show.silverPrice,
      GOLD: show.goldPrice,
      PLATINUM: show.platinumPrice,
    };
    const priced = showSeats.map((seat) => ({
      seatId: seat.seatId,
      category: seat.seat.category,
      seatPrice: categoryPrice[seat.seat.category],
    }));
    const breakdown = calculatePrice(priced);
    const booking = await prisma.booking.create({
      data: {
        bookingReference: `NR-SEED${String(index + 1).padStart(2, '0')}`,
        userId: customer.id,
        showId: show.id,
        numberOfSeats: priced.length,
        ticketAmount: breakdown.ticketAmount,
        convenienceFee: breakdown.convenienceFee,
        gstAmount: breakdown.gstAmount,
        totalAmount: breakdown.totalAmount,
        bookingStatus: 'CONFIRMED',
        paymentStatus: 'PAID',
        seats: {
          create: priced.map((seat) => ({
            seatId: seat.seatId,
            seatPrice: seat.seatPrice,
            seatCategory: seat.category,
          })),
        },
        payments: {
          create: {
            paymentGateway: 'MOCK',
            gatewayOrderId: `mock_seed_order_${index + 1}`,
            gatewayPaymentId: `mock_seed_pay_${index + 1}`,
            amount: breakdown.totalAmount,
            status: 'PAID',
            paymentMethod: 'seed',
          },
        },
      },
    });
    await prisma.showSeat.updateMany({
      where: { showId: show.id, seatId: { in: priced.map((seat) => seat.seatId) } },
      data: { status: 'BOOKED', bookingId: booking.id, lockedBy: null, lockedUntil: null },
    });
  }

  const cities = await prisma.city.count();
  const theatres = await prisma.theatre.count();
  const screens = await prisma.screen.count();
  const seats = await prisma.seat.count();
  const shows = await prisma.show.count();
  const bookings = await prisma.booking.count();

  console.log('\nSeed complete.');
  console.log(`  cities: ${cities}`);
  console.log(`  theatres: ${theatres} (${screens} screens, ${seats} seats)`);
  console.log(`  movies: ${movieRecords.length}`);
  console.log(`  shows: ${shows}`);
  console.log(`  sample bookings: ${bookings}`);
  console.log('\nDevelopment accounts:');
  console.log(`  Admin:    ${ADMIN.email} / ${ADMIN.password}`);
  console.log(`  Customer: ${CUSTOMER.email} / ${CUSTOMER.password}`);
  console.log(`  Admin id: ${admin.id}, customer id: ${customer.id}`);
  console.log(
    `  Sample booking totals use ${moneyLabel(14000)} / ${moneyLabel(18000)} / ${moneyLabel(27000)} seat tiers.`,
  );
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
