import { ShippingRate } from '../types';

// Sri Lankan district-based shipping rates (using real courier rates)
export const shippingRates: ShippingRate[] = [
  // Western Province
  { district: 'Colombo', province: 'Western', rate: 250, estimatedDays: '1-2' },
  { district: 'Gampaha', province: 'Western', rate: 300, estimatedDays: '1-2' },
  { district: 'Kalutara', province: 'Western', rate: 350, estimatedDays: '1-2' },
  
  // Central Province
  { district: 'Kandy', province: 'Central', rate: 400, estimatedDays: '2-3' },
  { district: 'Matale', province: 'Central', rate: 450, estimatedDays: '2-3' },
  { district: 'Nuwara Eliya', province: 'Central', rate: 500, estimatedDays: '2-4' },
  
  // Southern Province
  { district: 'Galle', province: 'Southern', rate: 450, estimatedDays: '2-3' },
  { district: 'Matara', province: 'Southern', rate: 500, estimatedDays: '2-4' },
  { district: 'Hambantota', province: 'Southern', rate: 550, estimatedDays: '3-4' },
  
  // Northern Province
  { district: 'Jaffna', province: 'Northern', rate: 600, estimatedDays: '3-5' },
  { district: 'Kilinochchi', province: 'Northern', rate: 650, estimatedDays: '3-5' },
  { district: 'Mannar', province: 'Northern', rate: 700, estimatedDays: '4-6' },
  { district: 'Mullaitivu', province: 'Northern', rate: 700, estimatedDays: '4-6' },
  { district: 'Vavuniya', province: 'Northern', rate: 600, estimatedDays: '3-5' },
  
  // Eastern Province
  { district: 'Batticaloa', province: 'Eastern', rate: 550, estimatedDays: '3-4' },
  { district: 'Ampara', province: 'Eastern', rate: 600, estimatedDays: '3-5' },
  { district: 'Trincomalee', province: 'Eastern', rate: 500, estimatedDays: '2-4' },
  
  // North Western Province
  { district: 'Kurunegala', province: 'North Western', rate: 400, estimatedDays: '2-3' },
  { district: 'Puttalam', province: 'North Western', rate: 450, estimatedDays: '2-3' },
  
  // North Central Province
  { district: 'Anuradhapura', province: 'North Central', rate: 500, estimatedDays: '2-4' },
  { district: 'Polonnaruwa', province: 'North Central', rate: 550, estimatedDays: '3-4' },
  
  // Uva Province
  { district: 'Badulla', province: 'Uva', rate: 500, estimatedDays: '2-4' },
  { district: 'Monaragala', province: 'Uva', rate: 550, estimatedDays: '3-4' },
  
  // Sabaragamuwa Province
  { district: 'Ratnapura', province: 'Sabaragamuwa', rate: 450, estimatedDays: '2-3' },
  { district: 'Kegalle', province: 'Sabaragamuwa', rate: 400, estimatedDays: '2-3' }
];

export const getShippingRate = (district: string): ShippingRate | null => {
  return shippingRates.find(rate => 
    rate.district.toLowerCase() === district.toLowerCase()
  ) || null;
};

export const getDistrictsByProvince = () => {
  const provinces: { [key: string]: string[] } = {};
  
  shippingRates.forEach(rate => {
    if (!provinces[rate.province]) {
      provinces[rate.province] = [];
    }
    provinces[rate.province].push(rate.district);
  });
  
  return provinces;
};