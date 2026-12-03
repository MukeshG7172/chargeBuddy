'use client'

/**
 * Tamil Nadu mock EV charging network spaced across ~35-40 km intervals along
 * state highways (NH 48, NH 44, NH 32 / ECR, NH 38, NH 544, NH 79, NH 81, NH 83, NH 87).
 * Used as fallback/overlay on the Explore Map and within Trip Planner's 40 km stop radius.
 */

export const TAMIL_NADU_RANGE_KM = 40

export const TAMIL_NADU_CITIES = [
  ['Chennai', 13.0827, 80.2707],
  ['Sriperumbudur', 12.9675, 79.9436],
  ['Kanchipuram', 12.8342, 79.7036],
  ['Chengalpattu', 12.6819, 79.9888],
  ['Mahabalipuram', 12.6208, 80.1944],
  ['Tindivanam', 12.233, 79.6508],
  ['Pondicherry', 11.9416, 79.8083],
  ['Villupuram', 11.9401, 79.4861],
  ['Cuddalore', 11.748, 79.7714],
  ['Chidambaram', 11.3982, 79.6954],
  ['Tiruvannamalai', 12.2253, 79.0747],
  ['Vellore', 12.9165, 79.1325],
  ['Ambur', 12.7915, 78.7167],
  ['Vaniyambadi', 12.6825, 78.621],
  ['Krishnagiri', 12.5186, 78.2137],
  ['Hosur', 12.7409, 77.8253],
  ['Dharmapuri', 12.1211, 78.1582],
  ['Kallakurichi', 11.7384, 78.9639],
  ['Attur', 11.5944, 78.6004],
  ['Salem', 11.6643, 78.146],
  ['Namakkal', 11.2189, 78.1677],
  ['Erode', 11.341, 77.7172],
  ['Tiruppur', 11.1085, 77.3411],
  ['Coimbatore', 11.0168, 76.9558],
  ['Pollachi', 10.6589, 77.0082],
  ['Ooty', 11.4102, 76.695],
  ['Karur', 10.9601, 78.0766],
  ['Perambalur', 11.2342, 78.8807],
  ['Trichy', 10.7905, 78.7047],
  ['Thanjavur', 10.787, 79.1378],
  ['Kumbakonam', 10.9602, 79.3845],
  ['Nagapattinam', 10.7672, 79.8449],
  ['Pudukkottai', 10.3797, 78.8208],
  ['Dindigul', 10.3624, 77.9695],
  ['Madurai', 9.9252, 78.1198],
  ['Theni', 10.0104, 77.4768],
  ['Karaikudi', 10.0735, 78.7732],
  ['Sivaganga', 9.8433, 78.4809],
  ['Ramanathapuram', 9.3639, 78.8395],
  ['Rameswaram', 9.2876, 79.3129],
  ['Virudhunagar', 9.568, 77.9624],
  ['Kovilpatti', 9.1715, 77.8696],
  ['Tirunelveli', 8.7139, 77.7567],
  ['Tuticorin', 8.7642, 78.1348],
  ['Nagercoil', 8.1833, 77.4119],
  ['Kanyakumari', 8.0883, 77.5385],
  ['Bengaluru', 12.9716, 77.5946],
].map(([name, lat, lng]) => ({ name, lat, lng }))

const RAW_TN_CHARGERS = [
  // NH 48 / NH 44: Chennai -> Hosur
  ['tn-mock-01', 'Koyambedu Metro Fast Hub', 'Poonamallee High Rd, Koyambedu, Chennai', 'Chennai', 'NH 48', 13.0694, 80.1948, 'CCS_2', 50, 14.5, 'Karthik S.', 'AVAILABLE'],
  ['tn-mock-02', 'Sriperumbudur EV Plaza', 'Bangalore Hwy NH 48, Sriperumbudur', 'Sriperumbudur', 'NH 48', 12.9675, 79.9436, 'CCS_2', 50, 15.0, 'Suresh Kumar', 'AVAILABLE'],
  ['tn-mock-03', 'Kanchipuram Silk City Charger', 'Enathur Bypass, Kanchipuram', 'Kanchipuram', 'NH 48', 12.8342, 79.7036, 'TYPE_2', 22, 13.5, 'Bala Murugan', 'AVAILABLE'],
  ['tn-mock-04', 'Ranipet SIPCOT Express Hub', 'NH 48 Walajah Tollgate, Ranipet', 'Ranipet', 'NH 48', 12.9246, 79.3339, 'CCS_2', 60, 17.5, 'Praveen Raj', 'AVAILABLE'],
  ['tn-mock-05', 'Vellore VIT Highway Hub', 'Katpadi Main Rd, Vellore', 'Vellore', 'NH 48', 12.9165, 79.1325, 'CCS_2', 50, 16.0, 'Raghavan N.', 'AVAILABLE'],
  ['tn-mock-06', 'Pallikonda Toll Supercharger', 'NH 48 Service Rd, Pallikonda', 'Pallikonda', 'NH 48', 12.9056, 78.9488, 'CCS_2', 50, 16.5, 'Dinesh Babu', 'AVAILABLE'],
  ['tn-mock-07', 'Ambur Biryani Highway Point', 'Chennai-Bengaluru Hwy, Ambur', 'Ambur', 'NH 48', 12.7915, 78.7167, 'CCS_2', 60, 18.0, 'Imran Khan', 'AVAILABLE'],
  ['tn-mock-08', 'Vaniyambadi Rapid Grid', 'NH 48 Bypass, Vaniyambadi', 'Vaniyambadi', 'NH 48', 12.6825, 78.621, 'TYPE_2', 22, 14.0, 'Murali V.', 'AVAILABLE'],
  ['tn-mock-09', 'Bargur Junction EV Stop', 'NH 48 Junction, Bargur', 'Bargur', 'NH 48', 12.5446, 78.3601, 'CCS_2', 50, 17.0, 'Senthil Nathan', 'AVAILABLE'],
  ['tn-mock-10', 'Krishnagiri Highway Oasis', 'NH 44 Toll Plaza, Krishnagiri', 'Krishnagiri', 'NH 44', 12.5186, 78.2137, 'CCS_2', 60, 18.5, 'Lakshmi Narayanan', 'AVAILABLE'],
  ['tn-mock-11', 'Shoolagiri Food Court Charger', 'NH 44 Shoolagiri Town', 'Shoolagiri', 'NH 44', 12.6606, 78.0067, 'CCS_2', 50, 17.5, 'Anand Kumar', 'AVAILABLE'],
  ['tn-mock-12', 'Hosur Border Express Plaza', 'SIPCOT Phase II, Hosur', 'Hosur', 'NH 44', 12.7409, 77.8253, 'CCS_2', 60, 18.0, 'Deepak Menon', 'AVAILABLE'],

  // ECR / NH 32 Coast: Chennai -> Pondicherry -> Nagapattinam
  ['tn-mock-13', 'Sholinganallur OMR Grid Hub', 'OMR IT Expressway, Chennai', 'Chennai', 'ECR', 12.901, 80.2279, 'TYPE_2', 22, 13.0, 'Vignesh R.', 'AVAILABLE'],
  ['tn-mock-14', 'Mahabalipuram Heritage EV Stop', 'East Coast Rd, Mahabalipuram', 'Mahabalipuram', 'ECR', 12.6208, 80.1944, 'CCS_2', 30, 15.5, 'Priya Sundar', 'AVAILABLE'],
  ['tn-mock-15', 'Kalpakkam Coastal Charger', 'ECR Sadras Rd, Kalpakkam', 'Kalpakkam', 'ECR', 12.5567, 80.1753, 'TYPE_2', 22, 14.0, 'Harish K.', 'AVAILABLE'],
  ['tn-mock-16', 'Marakkanam ECR Diner Hub', 'East Coast Rd, Marakkanam', 'Marakkanam', 'ECR', 12.195, 79.9482, 'CCS_2', 50, 16.5, 'Nandha Kumar', 'AVAILABLE'],
  ['tn-mock-17', 'Pondicherry White Town Hub', 'Beach Rd Promenade, Pondicherry', 'Pondicherry', 'ECR', 11.9416, 79.8083, 'CCS_2', 50, 16.0, 'Aravindh G.', 'AVAILABLE'],
  ['tn-mock-18', 'Cuddalore Port Bypass', 'NH 32 Silver Beach Rd, Cuddalore', 'Cuddalore', 'NH 32', 11.748, 79.7714, 'TYPE_2', 22, 13.5, 'Selvam P.', 'AVAILABLE'],
  ['tn-mock-19', 'Chidambaram Temple City Grid', 'Annamalai Nagar Rd, Chidambaram', 'Chidambaram', 'NH 32', 11.3982, 79.6954, 'CCS_2', 30, 14.5, 'Natarajan S.', 'AVAILABLE'],
  ['tn-mock-20', 'Mayiladuthurai Delta Point', 'Kumbakonam Hwy, Mayiladuthurai', 'Mayiladuthurai', 'NH 32', 11.1018, 79.652, 'TYPE_2', 22, 14.0, 'Gokul Raj', 'AVAILABLE'],
  ['tn-mock-21', 'Nagapattinam Coastal Express', 'ECR Bypass, Nagapattinam', 'Nagapattinam', 'NH 32', 10.7672, 79.8449, 'CCS_2', 50, 17.0, 'Maheshwaran T.', 'BUSY'],

  // NH 32 / NH 38 / NH 44: Chengalpattu -> Trichy -> Madurai -> Kanyakumari
  ['tn-mock-22', 'Chengalpattu GST Supercharger', 'GST Rd NH 32, Chengalpattu', 'Chengalpattu', 'NH 32', 12.6819, 79.9888, 'CCS_2', 60, 17.0, 'Rajeshwari M.', 'AVAILABLE'],
  ['tn-mock-23', 'Madurantakam Lakeview Hub', 'NH 32 Bypass, Madurantakam', 'Madurantakam', 'NH 32', 12.5078, 79.8856, 'TYPE_2', 22, 13.5, 'Sathish K.', 'AVAILABLE'],
  ['tn-mock-24', 'Tindivanam Highway Plaza', 'NH 32 Junction, Tindivanam', 'Tindivanam', 'NH 32', 12.233, 79.6508, 'CCS_2', 50, 16.5, 'Ganesh Babu', 'AVAILABLE'],
  ['tn-mock-25', 'Villupuram Express Supercharger', 'Chennai-Trichy Bypass, Villupuram', 'Villupuram', 'NH 32', 11.9401, 79.4861, 'CCS_2', 60, 17.5, 'Saravanan R.', 'AVAILABLE'],
  ['tn-mock-26', 'Ulundurpet Toll Plaza Hub', 'NH 38 / NH 79 Fork, Ulundurpet', 'Ulundurpet', 'NH 38', 11.6917, 79.2905, 'CCS_2', 60, 18.0, 'Mohan Raj', 'AVAILABLE'],
  ['tn-mock-27', 'Veppur Highway Oasis', 'Trichy Hwy NH 38, Veppur', 'Veppur', 'NH 38', 11.3987, 79.0265, 'CCS_2', 50, 16.5, 'Venkatesh D.', 'AVAILABLE'],
  ['tn-mock-28', 'Perambalur Bypass Fast Grid', 'NH 38 Bypass, Perambalur', 'Perambalur', 'NH 38', 11.2342, 78.8807, 'CCS_2', 50, 17.0, 'Surya Prakash', 'AVAILABLE'],
  ['tn-mock-29', 'Samayapuram Toll EV Stop', 'NH 38 Samayapuram, Trichy', 'Samayapuram', 'NH 38', 10.9355, 78.742, 'TYPE_2', 22, 14.0, 'Ramesh K.', 'AVAILABLE'],
  ['tn-mock-30', 'Trichy Central Rockfort Hub', 'Mannarpuram NH 38, Trichy', 'Trichy', 'NH 38', 10.7905, 78.7047, 'CCS_2', 60, 18.0, 'Srinivasan P.', 'AVAILABLE'],
  ['tn-mock-31', 'Viralimalai Midway Charger', 'Trichy-Madurai Hwy, Viralimalai', 'Viralimalai', 'NH 38', 10.602, 78.545, 'CCS_2', 50, 16.5, 'Palaniappan M.', 'AVAILABLE'],
  ['tn-mock-32', 'Thuvarankurichi Express Grid', 'NH 38 Plaza, Thuvarankurichi', 'Thuvarankurichi', 'NH 38', 10.334, 78.392, 'CCS_2', 50, 17.0, 'Jeevanantham K.', 'AVAILABLE'],
  ['tn-mock-33', 'Melur Bypass EV Lounge', 'NH 38 Bypass, Melur', 'Melur', 'NH 38', 10.0309, 78.3385, 'TYPE_2', 22, 14.0, 'Pandian R.', 'AVAILABLE'],
  ['tn-mock-34', 'Madurai Mattuthavani Supercharger', 'Ring Rd, Madurai', 'Madurai', 'NH 44', 9.9252, 78.1198, 'CCS_2', 60, 18.0, 'Meenakshi EV Hub', 'AVAILABLE'],
  ['tn-mock-35', 'Virudhunagar Bypass Hub', 'NH 44 Bypass, Virudhunagar', 'Virudhunagar', 'NH 44', 9.568, 77.9624, 'CCS_2', 50, 16.5, 'Thangavel S.', 'AVAILABLE'],
  ['tn-mock-36', 'Kovilpatti Highway Express', 'NH 44 Main Rd, Kovilpatti', 'Kovilpatti', 'NH 44', 9.1715, 77.8696, 'CCS_2', 50, 16.0, 'Mariappan N.', 'AVAILABLE'],
  ['tn-mock-37', 'Kayathar Wind Corridor Point', 'NH 44 Windmill Stretch, Kayathar', 'Kayathar', 'NH 44', 8.9472, 77.7755, 'TYPE_2', 30, 14.5, 'Arunachalam V.', 'AVAILABLE'],
  ['tn-mock-38', 'Tirunelveli Vannarpettai Hub', 'Trivandrum Rd NH 44, Tirunelveli', 'Tirunelveli', 'NH 44', 8.7139, 77.7567, 'CCS_2', 60, 17.5, 'Nellai EV Point', 'AVAILABLE'],
  ['tn-mock-39', 'Valliyur Southern Gateway', 'NH 44 Toll Rd, Valliyur', 'Valliyur', 'NH 44', 8.3852, 77.6143, 'CCS_2', 50, 16.5, 'Jeyakumar D.', 'AVAILABLE'],
  ['tn-mock-40', 'Nagercoil Cape Plaza', 'KP Rd Bypass, Nagercoil', 'Nagercoil', 'NH 44', 8.1833, 77.4119, 'CCS_2', 50, 16.0, 'Christober J.', 'AVAILABLE'],
  ['tn-mock-41', 'Kanyakumari Triveni Fast Hub', 'Sunset Point Rd, Kanyakumari', 'Kanyakumari', 'NH 44', 8.0883, 77.5385, 'CCS_2', 50, 17.0, 'Kumari Grid', 'AVAILABLE'],

  // Central & Western Corridors: Ulundurpet -> Salem -> Coimbatore -> Ooty & Dharmapuri / Dindigul
  ['tn-mock-42', 'Kallakurichi Highway Hub', 'NH 79 Bypass, Kallakurichi', 'Kallakurichi', 'NH 79', 11.7384, 78.9639, 'CCS_2', 50, 16.0, 'Elango M.', 'AVAILABLE'],
  ['tn-mock-43', 'Attur Valley EV Station', 'Salem-Ulundurpet NH 79, Attur', 'Attur', 'NH 79', 11.5944, 78.6004, 'CCS_2', 50, 16.5, 'Kandasamy R.', 'AVAILABLE'],
  ['tn-mock-44', 'Vazhapadi Foothills Charger', 'NH 79 Hwy, Vazhapadi', 'Vazhapadi', 'NH 79', 11.6531, 78.4048, 'TYPE_2', 22, 13.5, 'Siva Kumar', 'AVAILABLE'],
  ['tn-mock-45', 'Salem Five Roads Supercharger', 'Omalur Main Rd NH 544, Salem', 'Salem', 'NH 544', 11.6643, 78.146, 'CCS_2', 60, 18.0, 'Salem Steel Grid', 'AVAILABLE'],
  ['tn-mock-46', 'Sankari Highway Plaza', 'NH 544 Bypass, Sankari', 'Sankari', 'NH 544', 11.473, 77.871, 'CCS_2', 50, 16.5, 'Nataraj K.', 'AVAILABLE'],
  ['tn-mock-47', 'Erode Perundurai Express Hub', 'NH 544 Perundurai, Erode', 'Erode', 'NH 544', 11.2758, 77.5831, 'CCS_2', 60, 17.5, 'Kongu EV Park', 'AVAILABLE'],
  ['tn-mock-48', 'Avinashi / Tiruppur Link Hub', 'NH 544 Bypass, Avinashi', 'Avinashi', 'NH 544', 11.1926, 77.2686, 'CCS_2', 50, 16.5, 'Tiruppur Textiles EV', 'AVAILABLE'],
  ['tn-mock-49', 'Coimbatore Avinashi Gateway', 'Avinashi Rd, Peelamedu, Coimbatore', 'Coimbatore', 'NH 544', 11.0168, 76.9558, 'CCS_2', 60, 17.5, 'Kovai Charge Hub', 'AVAILABLE'],
  ['tn-mock-50', 'Pollachi Coconut Grove Stop', 'Coimbatore Rd, Pollachi', 'Pollachi', 'NH 83', 10.6589, 77.0082, 'TYPE_2', 30, 14.5, 'Subramani S.', 'AVAILABLE'],
  ['tn-mock-51', 'Mettupalayam Nilgiris Base', 'Ooty Main Rd, Mettupalayam', 'Mettupalayam', 'NH 181', 11.3005, 76.9355, 'CCS_2', 50, 16.5, 'Raja Sekar', 'AVAILABLE'],
  ['tn-mock-52', 'Ooty Charing Cross Hill Hub', 'Commercial Rd, Ooty', 'Ooty', 'NH 181', 11.4102, 76.695, 'TYPE_2', 22, 15.5, 'Nilgiri Eco Grid', 'AVAILABLE'],
  ['tn-mock-53', 'Dharmapuri Highway Oasis', 'NH 44 Bypass, Dharmapuri', 'Dharmapuri', 'NH 44', 12.1211, 78.1582, 'CCS_2', 50, 16.5, 'Madesh V.', 'AVAILABLE'],
  ['tn-mock-54', 'Thoppur Ghat Supercharger', 'NH 44 Toll Plaza, Thoppur', 'Thoppur', 'NH 44', 11.9442, 78.0598, 'CCS_2', 60, 18.0, 'Ghat EV Stop', 'AVAILABLE'],
  ['tn-mock-55', 'Namakkal Poultry Town Hub', 'NH 44 Salem Rd, Namakkal', 'Namakkal', 'NH 44', 11.2189, 78.1677, 'CCS_2', 50, 16.0, 'Ponnusamy K.', 'AVAILABLE'],
  ['tn-mock-56', 'Karur Textile Bypass Grid', 'NH 44 Bypass, Karur', 'Karur', 'NH 44', 10.9601, 78.0766, 'CCS_2', 50, 16.5, 'Chezhiyan R.', 'AVAILABLE'],
  ['tn-mock-57', 'Vedasandur Highway Plaza', 'NH 44 Rd, Vedasandur', 'Vedasandur', 'NH 44', 10.5315, 77.9472, 'TYPE_2', 30, 14.5, 'Murugesan T.', 'AVAILABLE'],
  ['tn-mock-58', 'Dindigul Rock City Hub', 'NH 44 / NH 83 Junction, Dindigul', 'Dindigul', 'NH 44', 10.3624, 77.9695, 'CCS_2', 60, 17.5, 'Arockiaraj S.', 'AVAILABLE'],
  ['tn-mock-59', 'Kodai Road Foothills Stop', 'NH 44 Kodai Exit, Dindigul Dist', 'Kodai Road', 'NH 44', 10.1753, 77.9265, 'CCS_2', 50, 16.5, 'Hillview EV', 'AVAILABLE'],

  // Delta, Tiruvannamalai & South-East Tamil Nadu
  ['tn-mock-60', 'Tiruvannamalai Girivalam Hub', 'Vellore Rd, Tiruvannamalai', 'Tiruvannamalai', 'NH 38', 12.2253, 79.0747, 'CCS_2', 50, 15.5, 'Arunachala EV', 'AVAILABLE'],
  ['tn-mock-61', 'Gingee Fort Express Charger', 'NH 77 Tindivanam Rd, Gingee', 'Gingee', 'NH 77', 12.2546, 79.4177, 'TYPE_2', 22, 13.5, 'Kishore P.', 'AVAILABLE'],
  ['tn-mock-62', 'Thanjavur Big Temple Hub', 'Trichy Rd, Thanjavur', 'Thanjavur', 'NH 83', 10.787, 79.1378, 'CCS_2', 50, 16.0, 'Chola Grid', 'AVAILABLE'],
  ['tn-mock-63', 'Kumbakonam Heritage EV Point', 'Chennai Rd, Kumbakonam', 'Kumbakonam', 'NH 36', 10.9602, 79.3845, 'TYPE_2', 22, 14.0, 'Balaji V.', 'AVAILABLE'],
  ['tn-mock-64', 'Pudukkottai Palace Bypass', 'Trichy-Rameswaram Hwy, Pudukkottai', 'Pudukkottai', 'NH 336', 10.3797, 78.8208, 'CCS_2', 50, 16.5, 'Rajendran M.', 'AVAILABLE'],
  ['tn-mock-65', 'Karaikudi Chettinad Charger', 'NH 383 Sekkalai Rd, Karaikudi', 'Karaikudi', 'NH 383', 10.0735, 78.7732, 'CCS_2', 50, 16.0, 'Chettinad EV', 'AVAILABLE'],
  ['tn-mock-66', 'Sivaganga Highway Hub', 'Madurai-Thondi Rd, Sivaganga', 'Sivaganga', 'NH 85', 9.8433, 78.4809, 'TYPE_2', 22, 14.0, 'Kathiravan P.', 'AVAILABLE'],
  ['tn-mock-67', 'Paramakudi Vaigai Charger', 'NH 87 Hwy, Paramakudi', 'Paramakudi', 'NH 87', 9.5453, 78.5912, 'CCS_2', 50, 16.5, 'Velmurugan K.', 'AVAILABLE'],
  ['tn-mock-68', 'Ramanathapuram Coastal Hub', 'NH 87 Bypass, Ramanathapuram', 'Ramanathapuram', 'NH 87', 9.3639, 78.8395, 'CCS_2', 50, 17.0, 'Sethupathi EV', 'AVAILABLE'],
  ['tn-mock-69', 'Rameswaram Pamban Gateway', 'NH 87 Island Rd, Rameswaram', 'Rameswaram', 'NH 87', 9.2876, 79.3129, 'TYPE_2', 30, 15.5, 'Island Charge', 'AVAILABLE'],
  ['tn-mock-70', 'Usilampatti Gateway Stop', 'NH 85 Theni Rd, Usilampatti', 'Usilampatti', 'NH 85', 9.9652, 77.7885, 'TYPE_2', 22, 14.0, 'Pandiyarajan S.', 'AVAILABLE'],
  ['tn-mock-71', 'Theni Western Ghats Hub', 'Periyakulam Rd NH 183, Theni', 'Theni', 'NH 183', 10.0104, 77.4768, 'CCS_2', 50, 16.5, 'Cardamom Valley EV', 'AVAILABLE'],
  ['tn-mock-72', 'Tuticorin Pearl Port Grid', 'Palayamkottai Rd NH 138, Tuticorin', 'Tuticorin', 'NH 138', 8.7642, 78.1348, 'CCS_2', 50, 16.5, 'Pearl City EV', 'AVAILABLE'],
]

export const TAMIL_NADU_MOCK_CHARGERS = RAW_TN_CHARGERS.map(
  ([id, title, address, city, highway, latitude, longitude, connectorType, powerOutputKw, pricePerKwh, hostName, status]) => ({
    id,
    title,
    address,
    city,
    highway,
    latitude,
    longitude,
    connectorType,
    powerOutputKw,
    pricePerKwh,
    pricePerHour: Math.round(pricePerKwh * powerOutputKw * 0.65),
    hostName,
    status,
    isMock: true,
    rangeKm: TAMIL_NADU_RANGE_KM,
  }),
)

function toRad(deg) {
  return (deg * Math.PI) / 180
}

export function haversineKm(lat1, lng1, lat2, lng2) {
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export function getMockChargerById(id) {
  return TAMIL_NADU_MOCK_CHARGERS.find((c) => c.id === id) || null
}

/** Return Tamil Nadu mock chargers within `radiusKm` (default 40 km), sorted nearest first. */
export function findMockChargersNear(lat, lng, radiusKm = TAMIL_NADU_RANGE_KM) {
  if (lat == null || lng == null) return []
  return TAMIL_NADU_MOCK_CHARGERS.map((c) => ({
    ...c,
    distanceKm: haversineKm(lat, lng, c.latitude, c.longitude),
  }))
    .filter((c) => c.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
}

/** Return unique Tamil Nadu mock chargers within `radiusKm` (40 km) of any point along a route path. */
export function findMockChargersAlongRoute(pathPoints = [], radiusKm = TAMIL_NADU_RANGE_KM) {
  if (!Array.isArray(pathPoints) || pathPoints.length === 0) return TAMIL_NADU_MOCK_CHARGERS
  return TAMIL_NADU_MOCK_CHARGERS.map((charger) => {
    let minDist = Infinity
    for (const pt of pathPoints) {
      if (pt?.lat == null || pt?.lng == null) continue
      const d = haversineKm(pt.lat, pt.lng, charger.latitude, charger.longitude)
      if (d < minDist) minDist = d
    }
    return { ...charger, distanceKm: minDist }
  })
    .filter((c) => c.distanceKm <= radiusKm)
    .sort((a, b) => a.distanceKm - b.distanceKm)
}
