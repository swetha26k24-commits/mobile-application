-- Shelter Finder — Sample Seed Data (Tamil Nadu & India focus)
-- Safe to run multiple times (uses ON CONFLICT DO NOTHING).

insert into public.shelters (
  id, name, category, description, address, neighborhood,
  latitude, longitude, total_beds, available_beds,
  timings, check_in_time, check_out_time, is_open_24_hours, is_active,
  phone, contact_name, facilities, rules, updated_by
)
values
  (
    'chennai-gcc-shelter-desk',
    'Greater Chennai Corporation — Homeless Night Shelter Desk',
    'all',
    'Municipal night shelter referral and emergency rescue desk connecting homeless individuals across Chennai to the nearest open shelter ward.',
    'Ripon Building, EVR Periyar Salai, Chennai, Tamil Nadu 600003',
    'Central Chennai',
    13.0819, 80.2719, 60, 18,
    'Open 24/7 (Helpline & Placement)',
    'Anytime (24/7)', 'Flexible', true, true,
    '1913', 'GCC Duty Officer',
    array['meals','showers','bedding','water','medical','wheelchair'],
    array['No ID required for emergency rescue.','Call 1913 for nearest open GCC night shelter across all zones.','Respect staff and fellow guests at all times.'],
    'System Seed'
  ),
  (
    'madurai-urban-shelter',
    'Madurai Corporation — Urban Shelter Support Point',
    'all',
    '24/7 civic emergency shelter guidance point near Thallakulam supporting night stay referrals, drinking water, and ambulance links.',
    'Arignar Anna Maligai, Thallakulam, Madurai, Tamil Nadu 625002',
    'Thallakulam',
    9.9391, 78.1217, 40, 12,
    'Open 24/7 Emergency Support',
    'Anytime', '8:00 AM', true, true,
    '112', 'Corporation Desk',
    array['meals','bedding','water','medical','wheelchair'],
    array['Call 112 for urgent placement.','Women helpline: 181. Childline: 1098.','No alcohol or weapons permitted.'],
    'System Seed'
  ),
  (
    'coimbatore-townhall-shelter',
    'Coimbatore Corporation — Night Shelter Assistance Point',
    'all',
    'Accessible urban shelter referral point offering clean night bunks, drinking water, and emergency medical coordination.',
    'Big Bazaar St, Town Hall, Coimbatore, Tamil Nadu 641001',
    'Town Hall',
    10.9969, 76.9616, 45, 16,
    'Open 24/7 Emergency Support',
    '5:30 PM – 10:00 PM', '8:00 AM', true, true,
    '112', 'Shift Coordinator',
    array['meals','showers','bedding','water','charging','storage'],
    array['No ID required for urgent overnight stays.','Keep belongings safely in assigned lockers.'],
    'System Seed'
  ),
  (
    'trichy-shelter-support',
    'Tiruchirappalli — Shelter Support Center',
    'family',
    'Safe support point assisting families, women, and elderly guests in Tiruchirappalli with clean beds and drinking water.',
    'Cantonment, Tiruchirappalli, Tamil Nadu 620001',
    'Cantonment',
    10.7905, 78.7047, 30, 8,
    'Open 24/7 Emergency Support',
    'Anytime', '9:00 AM', true, true,
    '112', 'Duty Officer',
    array['meals','bedding','water','mental_health','wheelchair'],
    array['Priority for families with children and senior citizens (14567).','Quiet hours from 9:30 PM to 6:30 AM.'],
    'System Seed'
  ),
  (
    'salem-fort-night-shelter',
    'Salem — Urban Night Shelter Help Point',
    'men',
    'Warm night shelter referral point providing clean bedding, evening meal guidance, and safe overnight storage.',
    'Fort Main Rd, Salem, Tamil Nadu 636001',
    'Salem Fort',
    11.6643, 78.1460, 32, 3,
    '6:00 PM – 8:00 AM daily',
    '6:00 PM – 9:30 PM', '8:00 AM', false, true,
    '112', 'Night Lead',
    array['meals','bedding','water','storage'],
    array['Doors open at 6:00 PM daily.','No smoking, alcohol, or open flames inside.'],
    'System Seed'
  )
on conflict (id) do nothing;
