const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors());
app.use(bodyParser.json());

const volunteers = [
  { id: 1, name: 'Volunteer A', contact: '1111111111', latitude: 28.7041, longitude: 77.1025 },
  { id: 2, name: 'Volunteer B', contact: '2222222222', latitude: 28.5355, longitude: 77.3910 }
];

const hospitals = [
  { id: 1, name: 'City Hospital', contact: '3333333333', latitude: 28.6448, longitude: 77.2167 },
  { id: 2, name: 'HealthCare Center', contact: '4444444444', latitude: 28.4595, longitude: 77.0266 }
];

let sosRequests = [];

app.get('/', (req, res) => {
  res.send('AreaSOS Backend Running');
});

app.get('/helpers', (req, res) => {
  res.json({ volunteers, hospitals });
});

app.get('/sos-requests', (req, res) => {
  const pending = sosRequests.filter(r => r.status === 'pending');
  res.json(pending);
});

app.post('/login', (req, res) => {
  const { role, name } = req.body;
  const users = role === 'volunteer' ? volunteers : hospitals;
  const user = users.find(u => u.name === name);
  if (user) res.json({ success: true, id: user.id, name: user.name, role });
  else res.status(401).json({ success: false, message: 'User not found' });
});

app.post('/register-volunteer', (req, res) => {
  const { name, contact } = req.body;
  const maxId = volunteers.length ? Math.max(...volunteers.map(v => v.id)) : 0;
  const newVolunteer = { id: maxId + 1, name, contact, latitude: null, longitude: null };
  volunteers.push(newVolunteer);
  io.emit('updatedHelpers', { volunteers, hospitals });
  res.json({ success: true, volunteer: newVolunteer });
});

app.post('/register-hospital', (req, res) => {
  const { name, contact } = req.body;
  const maxId = hospitals.length ? Math.max(...hospitals.map(h => h.id)) : 0;
  const newHospital = { id: maxId + 1, name, contact, latitude: null, longitude: null };
  hospitals.push(newHospital);
  io.emit('updatedHelpers', { volunteers, hospitals });
  res.json({ success: true, hospital: newHospital });
});

app.post('/sos', (req, res) => {
  const { latitude, longitude } = req.body;
  const id = Date.now();
  const newRequest = { id, latitude, longitude, status: 'pending', acceptedBy: null };
  sosRequests.push(newRequest);
  io.emit('newSOS', newRequest);
  res.json(newRequest);
});

app.post('/accept/:id', (req, res) => {
  const requestId = parseInt(req.params.id);
  const { helperId } = req.body;
  const request = sosRequests.find(r => r.id === requestId);
  if (!request) return res.status(404).json({ message: 'Request not found' });
  if (request.status === 'accepted') return res.status(400).json({ message: 'Already accepted' });
  request.status = 'accepted';
  request.acceptedBy = helperId;
  io.emit('requestAccepted', request);
  res.json({ message: 'Request accepted', request });
});

io.on('connection', (socket) => {
  console.log('A user connected');
});

server.listen(3000, () => {
  console.log('Server running on http://localhost:3000');
});
