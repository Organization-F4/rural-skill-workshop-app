// Demo data for local testing: `npm run seed`
// WARNING: deletes ALL users, workshops, registrations and notifications in MONGO_URI first.
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Workshop = require('./models/Workshop');
const Registration = require('./models/Registration');
const Notification = require('./models/Notification');

const daysFromNow = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(10, 0, 0, 0);
  return d;
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User.deleteMany(), Workshop.deleteMany(), Registration.deleteMany(), Notification.deleteMany()]);

  const organizer = await User.create({
    name: 'Ramesh Kumar', email: 'organizer@demo.com', password: 'demo123',
    role: 'organizer', location: 'Patna', phone: '9876543210',
  });
  const sita = await User.create({
    name: 'Sita Devi', email: 'participant@demo.com', password: 'demo123',
    role: 'participant', location: 'Gaya', phone: '9123456780',
  });
  const mohan = await User.create({
    name: 'Mohan Lal', email: 'mohan@demo.com', password: 'demo123',
    role: 'participant', location: 'Muzaffarpur',
  });

  const workshops = await Workshop.insertMany([
    { title: 'Silai Basics (Tailoring)', skillType: 'tailoring', location: 'Patna', date: daysFromNow(5), maxParticipants: 20, organizer: organizer._id, description: 'Sewing machine chalana, naap lena aur blouse cutting seekhein.' },
    { title: 'Smartphone & UPI Training', skillType: 'digital literacy', location: 'Gaya', date: daysFromNow(9), maxParticipants: 2, organizer: organizer._id, description: 'Phone se UPI payment, DigiLocker aur online form bharna.' },
    { title: 'Organic Kheti Workshop', skillType: 'farming', location: 'Muzaffarpur', date: daysFromNow(14), maxParticipants: 40, organizer: organizer._id, description: 'Vermicompost, jaivik khaad aur kam paani mein kheti.' },
    { title: 'Furniture Repair (Carpentry)', skillType: 'carpentry', location: 'Bhagalpur', date: daysFromNow(21), maxParticipants: 15, organizer: organizer._id, description: 'Lakdi ke tools, joints aur furniture repair.' },
  ]);

  await Registration.create([
    { user: sita._id, workshop: workshops[0]._id, status: 'registered' },
    { user: mohan._id, workshop: workshops[0]._id, status: 'attended' },
    { user: mohan._id, workshop: workshops[1]._id },
  ]);
  await Notification.create([
    { user: sita._id, title: 'Registration Confirmed', message: 'Aap "Silai Basics (Tailoring)" ke liye register ho gaye!' },
    { user: sita._id, title: 'Naya workshop', message: 'Gaya mein "Smartphone & UPI Training" aa raha hai.', read: true },
  ]);

  console.log('✅ Seed done. Logins (password demo123):');
  console.log('   organizer@demo.com  (organizer)');
  console.log('   participant@demo.com (participant)');
  console.log('   mohan@demo.com       (participant)');
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
