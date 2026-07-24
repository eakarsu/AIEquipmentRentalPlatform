const pool = require('./db');
const bcrypt = require('bcryptjs');

function requireDemoPassword() {
  const password = process.env.DEMO_PASSWORD || process.env.SEED_DEMO_PASSWORD || process.env.DEMO_SEED_PASSWORD || '';
  if (password.length < 12 || password.length > 1024) throw new Error('DEMO_PASSWORD must contain 12-1024 characters');
  return password;
}

async function seed() {
  console.log('Starting database seed...');

  // Drop and recreate tables
  await pool.query(`
    DROP TABLE IF EXISTS reviews CASCADE;
    DROP TABLE IF EXISTS rentals CASCADE;
    DROP TABLE IF EXISTS equipment CASCADE;
    DROP TABLE IF EXISTS users CASCADE;

    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      name VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'renter',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE equipment (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      category VARCHAR(100) NOT NULL,
      daily_rate DECIMAL(10,2) NOT NULL,
      weekly_rate DECIMAL(10,2),
      monthly_rate DECIMAL(10,2),
      location VARCHAR(255),
      condition_rating INTEGER DEFAULT 5,
      specifications JSONB DEFAULT '{}',
      image_url VARCHAR(500) DEFAULT '',
      status VARCHAR(50) DEFAULT 'available',
      owner_id INTEGER REFERENCES users(id),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE rentals (
      id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(id),
      renter_id INTEGER REFERENCES users(id),
      start_date DATE NOT NULL,
      end_date DATE NOT NULL,
      total_cost DECIMAL(10,2),
      status VARCHAR(50) DEFAULT 'pending',
      notes TEXT DEFAULT '',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );

    CREATE TABLE reviews (
      id SERIAL PRIMARY KEY,
      equipment_id INTEGER REFERENCES equipment(id),
      user_id INTEGER REFERENCES users(id),
      rating INTEGER CHECK (rating >= 1 AND rating <= 5),
      comment TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  console.log('Tables created.');

  // Seed users
  const password = await bcrypt.hash(requireDemoPassword(), 10);
  const users = await pool.query(`
    INSERT INTO users (email, password, name, role) VALUES
    ('admin@rental.com', $1, 'Admin User', 'admin'),
    ('john@rental.com', $1, 'John Smith', 'owner'),
    ('sarah@rental.com', $1, 'Sarah Johnson', 'owner'),
    ('mike@rental.com', $1, 'Mike Wilson', 'renter'),
    ('emily@rental.com', $1, 'Emily Davis', 'renter'),
    ('demo@rental.com', $1, 'Demo User', 'admin')
    RETURNING id
  `, [password]);

  const userIds = users.rows.map(u => u.id);
  console.log('Users seeded.');

  // Seed equipment (15+ items across categories)
  const equipmentData = [
    // Construction
    ['CAT 320 Excavator', 'Heavy-duty hydraulic excavator perfect for large construction projects. Features advanced hydraulic system with precision control.', 'Construction', 450, 2700, 9000, 'New York, NY', 9, '{"weight":"20 tons","engine":"CAT C7.1","bucket_capacity":"1.19 cu yd"}', 'https://placehold.co/400x300/e2e8f0/475569?text=Excavator', userIds[1]],
    ['Bobcat S650 Skid Steer', 'Versatile skid-steer loader for tight spaces. Excellent for grading, digging, and material handling.', 'Construction', 250, 1500, 5000, 'Los Angeles, CA', 8, '{"weight":"3,638 kg","engine":"Bobcat 2.4L","lift_capacity":"2,690 lbs"}', 'https://placehold.co/400x300/e2e8f0/475569?text=Skid+Steer', userIds[1]],
    ['JCB 3CX Backhoe Loader', 'Powerful backhoe loader with excellent digging depth and reach. Ideal for excavation and loading.', 'Construction', 350, 2100, 7000, 'Chicago, IL', 8, '{"weight":"8 tons","engine":"JCB EcoMAX","dig_depth":"18 ft"}', 'https://placehold.co/400x300/e2e8f0/475569?text=Backhoe', userIds[1]],
    ['Concrete Mixer Truck', 'Ready-mix concrete delivery truck with 10 cubic yard capacity. Perfect for large pours.', 'Construction', 500, 3000, 10000, 'Houston, TX', 7, '{"capacity":"10 cu yd","drum_speed":"0-15 RPM","discharge_height":"48 in"}', 'https://placehold.co/400x300/e2e8f0/475569?text=Mixer+Truck', userIds[2]],

    // Landscaping
    ['John Deere Z930M Zero-Turn Mower', 'Commercial-grade zero-turn mower with 60-inch deck. Maximum efficiency for large properties.', 'Landscaping', 150, 900, 3000, 'Miami, FL', 9, '{"deck_size":"60 in","engine":"25.5 HP Kawasaki","speed":"12 MPH"}', 'https://placehold.co/400x300/d1fae5/166534?text=Mower', userIds[2]],
    ['Vermeer BC1000XL Wood Chipper', 'High-performance wood chipper handles up to 12-inch diameter branches. Self-feeding design.', 'Landscaping', 200, 1200, 4000, 'Portland, OR', 8, '{"capacity":"12 in diameter","engine":"74 HP","feed_system":"Self-feeding"}', 'https://placehold.co/400x300/d1fae5/166534?text=Chipper', userIds[2]],
    ['Husqvarna PG 820 Floor Grinder', 'Professional concrete floor grinder for surface preparation and polishing.', 'Landscaping', 175, 1050, 3500, 'Denver, CO', 7, '{"grinding_width":"32 in","motor":"20 HP","weight":"820 lbs"}', 'https://placehold.co/400x300/d1fae5/166534?text=Grinder', userIds[1]],

    // Industrial
    ['Toyota 8FGU25 Forklift', 'Reliable 5,000 lb capacity forklift for warehouse and industrial use. Cushion tire model.', 'Industrial', 180, 1080, 3600, 'Dallas, TX', 9, '{"capacity":"5,000 lbs","lift_height":"189 in","engine":"Toyota 4Y"}', 'https://placehold.co/400x300/fef3c7/92400e?text=Forklift', userIds[1]],
    ['Genie GS-1930 Scissor Lift', 'Electric scissor lift with 19ft platform height. Perfect for indoor maintenance and installation.', 'Industrial', 120, 720, 2400, 'Seattle, WA', 8, '{"platform_height":"19 ft","capacity":"500 lbs","width":"30 in"}', 'https://placehold.co/400x300/fef3c7/92400e?text=Scissor+Lift', userIds[2]],
    ['Atlas Copco XAS 185 Air Compressor', 'Portable diesel air compressor delivering 185 CFM. Ideal for construction and industrial sites.', 'Industrial', 130, 780, 2600, 'Phoenix, AZ', 8, '{"cfm":"185","pressure":"100 PSI","fuel_capacity":"24 gal"}', 'https://placehold.co/400x300/fef3c7/92400e?text=Compressor', userIds[1]],

    // Events
    ['50kW Diesel Generator', 'Quiet-running 50kW generator for events and emergency backup. Sound-attenuated enclosure.', 'Events', 300, 1800, 6000, 'San Francisco, CA', 9, '{"power":"50 kW","fuel":"Diesel","runtime":"24 hrs","noise":"65 dB"}', 'https://placehold.co/400x300/ede9fe/5b21b6?text=Generator', userIds[2]],
    ['JBL VTX A12 Line Array System', 'Professional concert sound system with 12 line array speakers and subwoofers.', 'Events', 500, 3000, 10000, 'Nashville, TN', 10, '{"speakers":"12x line array","subs":"4x S28","power":"24,000W"}', 'https://placehold.co/400x300/ede9fe/5b21b6?text=Sound+System', userIds[1]],
    ['LED Video Wall 16x9', 'High-resolution LED video wall for events, concerts, and corporate presentations.', 'Events', 400, 2400, 8000, 'Las Vegas, NV', 9, '{"resolution":"3.9mm pixel pitch","size":"16x9 ft","brightness":"5000 nits"}', 'https://placehold.co/400x300/ede9fe/5b21b6?text=Video+Wall', userIds[2]],

    // Technology
    ['DJI Matrice 300 RTK Drone', 'Enterprise-grade drone with RTK positioning for surveying and inspection.', 'Technology', 350, 2100, 7000, 'San Diego, CA', 10, '{"flight_time":"55 min","range":"15 km","payload":"2.7 kg"}', 'https://placehold.co/400x300/dbeafe/1e40af?text=Drone', userIds[1]],
    ['Leica RTC360 3D Scanner', 'High-speed 3D laser scanner for building documentation and surveying.', 'Technology', 500, 3000, 10000, 'Boston, MA', 10, '{"scan_rate":"2M points/sec","range":"130m","accuracy":"1.9mm"}', 'https://placehold.co/400x300/dbeafe/1e40af?text=3D+Scanner', userIds[2]],
    ['Trimble SX12 Total Station', 'Robotic total station with scanning capabilities for precision surveying.', 'Technology', 280, 1680, 5600, 'Atlanta, GA', 9, '{"accuracy":"1 arc sec","range":"5,500m","scan_rate":"26,600 pts/sec"}', 'https://placehold.co/400x300/dbeafe/1e40af?text=Total+Station', userIds[1]],

    // Transportation
    ['20ft Flatbed Trailer', 'Heavy-duty flatbed trailer for equipment transport. Steel deck with tie-down points.', 'Transportation', 100, 600, 2000, 'Philadelphia, PA', 8, '{"length":"20 ft","capacity":"14,000 lbs","deck":"Steel","axles":"Tandem"}', 'https://placehold.co/400x300/fce7f3/9d174d?text=Trailer', userIds[2]],
    ['Ford F-550 Service Truck', 'Fully equipped service truck with crane, air compressor, and tool storage.', 'Transportation', 250, 1500, 5000, 'Detroit, MI', 7, '{"engine":"6.7L PowerStroke","crane":"3,000 lb","tools":"Full set"}', 'https://placehold.co/400x300/fce7f3/9d174d?text=Service+Truck', userIds[1]],
  ];

  for (const eq of equipmentData) {
    await pool.query(
      `INSERT INTO equipment (name, description, category, daily_rate, weekly_rate, monthly_rate, location, condition_rating, specifications, image_url, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      eq
    );
  }
  console.log(`${equipmentData.length} equipment items seeded.`);

  // Seed rentals (15+ items)
  const rentalData = [
    [1, userIds[3], '2024-01-15', '2024-01-22', 3150, 'active', 'Foundation excavation project'],
    [2, userIds[4], '2024-01-10', '2024-01-17', 1750, 'completed', 'Parking lot grading'],
    [3, userIds[3], '2024-02-01', '2024-02-14', 4900, 'active', 'Drainage installation'],
    [5, userIds[4], '2024-01-20', '2024-01-27', 900, 'completed', 'Golf course maintenance'],
    [8, userIds[3], '2024-02-05', '2024-02-12', 1260, 'active', 'Warehouse inventory move'],
    [11, userIds[4], '2024-03-01', '2024-03-03', 900, 'pending', 'Outdoor wedding event'],
    [12, userIds[3], '2024-02-14', '2024-02-16', 1500, 'pending', 'Music festival setup'],
    [14, userIds[4], '2024-01-25', '2024-01-30', 1750, 'completed', 'Property survey'],
    [4, userIds[3], '2024-02-10', '2024-02-15', 2500, 'active', 'Building foundation pour'],
    [6, userIds[4], '2024-01-28', '2024-02-04', 1400, 'completed', 'Tree removal project'],
    [9, userIds[3], '2024-02-20', '2024-02-27', 720, 'pending', 'HVAC installation'],
    [10, userIds[4], '2024-01-05', '2024-01-12', 910, 'completed', 'Construction site air tools'],
    [15, userIds[3], '2024-03-05', '2024-03-12', 3500, 'pending', 'Building scan documentation'],
    [17, userIds[4], '2024-02-15', '2024-02-22', 700, 'active', 'Equipment transport'],
    [13, userIds[3], '2024-03-10', '2024-03-12', 800, 'pending', 'Corporate presentation'],
    [16, userIds[4], '2024-02-01', '2024-02-08', 1960, 'completed', 'Land survey project'],
    [7, userIds[3], '2024-01-15', '2024-01-22', 1225, 'completed', 'Warehouse floor polishing'],
    [18, userIds[4], '2024-02-20', '2024-02-25', 1250, 'active', 'Mobile repair service'],
  ];

  for (const r of rentalData) {
    await pool.query(
      `INSERT INTO rentals (equipment_id, renter_id, start_date, end_date, total_cost, status, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      r
    );
  }
  console.log(`${rentalData.length} rentals seeded.`);

  // Seed reviews (15+ items)
  const reviewData = [
    [1, userIds[3], 5, 'Excellent excavator! Powerful and well-maintained. Made our project so much easier.'],
    [2, userIds[4], 4, 'Good skid steer, very maneuverable. Minor hydraulic leak but still functional.'],
    [3, userIds[3], 5, 'Perfect backhoe for our job. Delivered on time and in great condition.'],
    [5, userIds[4], 5, 'Best zero-turn mower I have used. Cut our mowing time in half.'],
    [8, userIds[3], 4, 'Reliable forklift. Smooth operation. Battery lasted all day.'],
    [11, userIds[4], 5, 'Generator was whisper quiet at our outdoor event. Highly recommended!'],
    [14, userIds[3], 5, 'Amazing drone for surveying. GPS accuracy was incredible.'],
    [12, userIds[4], 4, 'Great sound system. Setup instructions could be clearer though.'],
    [4, userIds[3], 3, 'Mixer truck worked fine but was a bit older than expected.'],
    [6, userIds[4], 5, 'Wood chipper handled everything we threw at it. Excellent machine.'],
    [9, userIds[3], 4, 'Scissor lift was perfect for our ceiling work. Easy to operate.'],
    [10, userIds[4], 4, 'Compressor delivered consistent airflow. No issues at all.'],
    [15, userIds[3], 5, '3D scanner produced incredible detail. Worth every penny.'],
    [17, userIds[4], 4, 'Flatbed trailer was in good condition. Tie-downs were secure.'],
    [13, userIds[3], 5, 'LED video wall was stunning. Made our corporate event look amazing.'],
    [16, userIds[4], 5, 'Total station was precise and easy to use. Great for our survey project.'],
    [18, userIds[3], 4, 'Service truck was well-equipped. The crane was very helpful.'],
    [7, userIds[4], 4, 'Floor grinder did an excellent job on our warehouse concrete.'],
  ];

  for (const r of reviewData) {
    await pool.query(
      'INSERT INTO reviews (equipment_id, user_id, rating, comment) VALUES ($1, $2, $3, $4)',
      r
    );
  }
  console.log(`${reviewData.length} reviews seeded.`);

  console.log('Database seeded successfully!');
  process.exit(0);
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
