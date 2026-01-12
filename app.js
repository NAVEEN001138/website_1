// public/app.js
const API = 'http://localhost:4000/api';
let token = null;

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  if (data.token) {
    token = data.token;
    document.getElementById('loginMsg').textContent = `Welcome, ${data.user.name}`;
    loadBookings();
  } else {
    document.getElementById('loginMsg').textContent = data.error || 'Login failed';
  }
});

document.getElementById('fetchSlots').addEventListener('click', async () => {
  const date = document.getElementById('dateFilter').value;
  const type = document.getElementById('typeFilter').value;
  const url = new URL(`${API}/slots`);
  if (date) url.searchParams.set('date', date);
  if (type) url.searchParams.set('type', type);
  const res = await fetch(url);
  const slots = await res.json();
  const tbody = document.querySelector('#slotsTable tbody');
  tbody.innerHTML = '';
  slots.forEach(s => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${s.date}</td>
      <td>${s.time_start} - ${s.time_end}</td>
      <td>${s.type}</td>
      <td>₹${s.price}</td>
      <td>${s.capacity_remaining}</td>
      <td><button ${s.capacity_remaining < 1 ? 'disabled' : ''} data-id="${s.id}">Book</button></td>
    `;
    tbody.appendChild(tr);
  });
  document.querySelectorAll('#slotsTable button[data-id]').forEach(btn => {
    btn.addEventListener('click', () => startBooking(btn.getAttribute('data-id')));
  });
});

async function startBooking(slotId) {
  if (!token) return alert('Please login first');
  const count = Number(prompt('Number of attendees? (1-6)')) || 1;
  const attendees = Array.from({ length: Math.min(6, count) }).map((_, i) => ({
    name: prompt(`Attendee ${i+1} name:`) || `Attendee ${i+1}`,
    id_type: 'Aadhaar',
    id_number: prompt(`Attendee ${i+1} ID number:`) || 'NA'
  }));
  const res = await fetch(`${API}/bookings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ slot_id: Number(slotId), attendees })
  });
  const booking = await res.json();
  if (booking.error) return alert(booking.error);

  // Simulate payment (replace with real gateway)
  const success = confirm('Proceed with payment? Click OK to simulate success, Cancel to fail.');
  const payRes = await fetch(`${API}/payments/confirm`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ booking_id: booking.id, success })
  });
  const pay = await payRes.json();
  alert(`Payment ${pay.payment_status}. Booking ${pay.status}.`);
  loadBookings();
}

async function loadBookings() {
  if (!token) return;
  const res = await fetch(`${API}/bookings`, { headers: { Authorization: `Bearer ${token}` } });
  const list = await res.json();
  const ul = document.getElementById('bookingList');
  ul.innerHTML = '';
  list.forEach(b => {
    const li = document.createElement('li');
    li.textContent = `#${b.id} | Slot ${b.slot_id} | ${b.status} | ₹${b.amount} | ${b.payment_status}`;
    ul.appendChild(li);
  });
}
