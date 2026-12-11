export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export const BANGLADESH_DISTRICTS = [
  'Dhaka', 'Chattogram', 'Gazipur', 'Narayanganj', 'Sylhet',
  'Rajshahi', 'Khulna', 'Rangpur', 'Mymensingh', 'Cumilla',
  'Jashore', 'Cox’s Bazar', 'Bogura', 'Dinajpur', 'Savar', 'Ashulia'
];

// Recipient blood group -> Compatible donor blood groups (Red Blood Cells)
const COMPATIBILITY_MAP = {
  'A+':  ['A+', 'A-', 'O+', 'O-'],
  'A-':  ['A-', 'O-'],
  'B+':  ['B+', 'B-', 'O+', 'O-'],
  'B-':  ['B-', 'O-'],
  'AB+': ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
  'AB-': ['A-', 'B-', 'AB-', 'O-'],
  'O+':  ['O+', 'O-'],
  'O-':  ['O-']
};

export function getCompatibleDonorGroups(recipientGroup) {
  if (!recipientGroup) return BLOOD_GROUPS;
  return COMPATIBILITY_MAP[recipientGroup] || [recipientGroup];
}

export function isRareBloodGroup(group) {
  return ['O-', 'AB-', 'A-', 'B-'].includes(group);
}

export function calculateCooldown(lastDonationDate, cooldownDays = 90) {
  if (!lastDonationDate) {
    return { eligible: true, daysPassed: cooldownDays, daysRemaining: 0, progress: 100, nextEligibleDate: null };
  }
  const last = new Date(lastDonationDate);
  const now = new Date();
  const diffMs = now.getTime() - last.getTime();
  const daysPassed = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  const daysRemaining = Math.max(0, cooldownDays - daysPassed);
  const progress = Math.min(100, Math.round((daysPassed / cooldownDays) * 100));
  const next = new Date(last.getTime() + cooldownDays * 24 * 60 * 60 * 1000);

  return {
    eligible: daysRemaining === 0,
    daysPassed,
    daysRemaining,
    progress,
    nextEligibleDate: next.toISOString().split('T')[0]
  };
}

export function getDonorBadges(donor) {
  const badges = [];
  if (!donor) return badges;
  if (donor.total_donations >= 1) badges.push({ id: 'first', label: 'First Drop', bn: 'প্রথম রক্তদান' });
  if (donor.total_donations >= 3) badges.push({ id: 'hero', label: 'Campus Lifesaver', bn: 'ক্যাম্পাস জীবনরক্ষক' });
  if (isRareBloodGroup(donor.blood_group)) badges.push({ id: 'rare', label: 'Rare Blood Guardian', bn: 'বিরল রক্তের অভিভাবক' });
  if (donor.available) badges.push({ id: 'rapid', label: 'Rapid Responder', bn: 'তাৎক্ষণিক সাড়াদাতা' });
  return badges;
}