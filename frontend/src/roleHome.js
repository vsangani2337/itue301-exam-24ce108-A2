const HOME_BY_ROLE = {
  customer: '/my-parcels',
  agent: '/agent',
  admin: '/admin',
};

export default function roleHome(role) {
  return HOME_BY_ROLE[role] || '/';
}
