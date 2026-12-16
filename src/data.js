// Mock fleet. `busy` = [startISO, endISO] ranges when the car is unavailable.
export const cars = [
  { id: 'c1', name: 'Lamborghini Huracán', cat: 'Supercar', price: 1450, trans: 'Automatic', fuel: 'Petrol', seats: 2, hp: 640, color: '#f2b705', busy: [['2026-12-20', '2026-12-28']] },
  { id: 'c2', name: 'Ferrari Roma', cat: 'Grand Tourer', price: 1200, trans: 'Automatic', fuel: 'Petrol', seats: 2, hp: 620, color: '#b3121f', busy: [] },
  { id: 'c3', name: 'Porsche 911 Cabriolet', cat: 'Convertible', price: 780, trans: 'Automatic', fuel: 'Petrol', seats: 4, hp: 450, color: '#d9d9dc', busy: [['2026-12-24', '2026-12-31']] },
  { id: 'c4', name: 'Range Rover Autobiography', cat: 'SUV', price: 560, trans: 'Automatic', fuel: 'Diesel', seats: 5, hp: 350, color: '#1d2b24', busy: [] },
  { id: 'c5', name: 'Mercedes-Maybach S 580', cat: 'Sedan', price: 950, trans: 'Automatic', fuel: 'Petrol', seats: 4, hp: 503, color: '#16161a', busy: [['2026-12-18', '2026-12-22']] },
  { id: 'c6', name: 'Bentley Continental GT', cat: 'Grand Tourer', price: 1100, trans: 'Automatic', fuel: 'Petrol', seats: 4, hp: 542, color: '#1f3a5f', busy: [] },
  { id: 'c7', name: 'Aston Martin DB12 Volante', cat: 'Convertible', price: 1250, trans: 'Automatic', fuel: 'Petrol', seats: 2, hp: 671, color: '#0e5c4a', busy: [] },
  { id: 'c8', name: 'Tesla Model S Plaid', cat: 'Sedan', price: 420, trans: 'Automatic', fuel: 'Electric', seats: 5, hp: 1020, color: '#e8e8ea', busy: [] },
  { id: 'c9', name: 'Rolls-Royce Cullinan', cat: 'SUV', price: 1500, trans: 'Automatic', fuel: 'Petrol', seats: 5, hp: 563, color: '#2a2a30', busy: [] },
  { id: 'c10', name: 'Audi R8 V10', cat: 'Supercar', price: 890, trans: 'Automatic', fuel: 'Petrol', seats: 2, hp: 602, color: '#6b6f78', busy: [] },
];

export const seedBookings = [
  { ref: 'AUR-4821', name: 'Karim B.', car: 'Ferrari Roma', from: '2026-12-12', to: '2026-12-15', total: 3600, status: 'Completed' },
  { ref: 'AUR-4830', name: 'Sofia M.', car: 'Porsche 911 Cabriolet', from: '2026-12-24', to: '2026-12-31', total: 5460, status: 'Confirmed' },
  { ref: 'AUR-4836', name: 'J. Laurent', car: 'Lamborghini Huracán', from: '2026-12-20', to: '2026-12-28', total: 11600, status: 'Confirmed' },
];
