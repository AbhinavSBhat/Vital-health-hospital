// =====================================================
// Vitalis Health: Supabase integration
// Add to your site:
//   <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
//   <script src="supabase-integration.js"></script>
// =====================================================

const SUPABASE_URL      = 'https://razbfeshgolntkdsmbbv.supabase.co'; // Dashboard > Settings > API
const SUPABASE_ANON_KEY = 'sb_publishable_gdfPO4-zFXIcYBKmd0zmug_lbeKlBDR';                // anon key ONLY, never service_role

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ---------- Sign up (creates auth user + profile via DB trigger) ----------
async function signUp({ email, password, fullName, phone }) {
  const { data, error } = await sb.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, phone } },
  });
  if (error) throw error;
  return data;
}

// ---------- Log in (and record the login) ----------
async function logIn(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;

  // Writes a login_events row and updates last_login_at / login_count
  const { error: logErr } = await sb.rpc('record_login', {
    p_user_agent: navigator.userAgent,
  });
  if (logErr) console.warn('Login not recorded:', logErr.message);

  return data;
}

async function logOut() {
  await sb.auth.signOut();
}

// ---------- Current user's profile (use for role-based UI) ----------
async function getMyProfile() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from('profiles').select('*').eq('id', user.id).single();
  if (error) throw error;
  return data;
}

// ---------- ADMIN: profiles that have logged in ----------
async function getLoggedInProfiles() {
  const { data, error } = await sb.from('logged_in_profiles').select('*');
  if (error) throw error;
  return data; // RLS returns rows only if the caller is an admin
}

// ---------- ADMIN: full login history ----------
async function getLoginHistory(limit = 100) {
  const { data, error } = await sb
    .from('login_events')
    .select('id, email, role, user_agent, logged_in_at')
    .order('logged_in_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

// ---------- ADMIN: render a table into <div id="admin-profiles"></div> ----------
async function renderLoggedInProfiles(containerId = 'admin-profiles') {
  const el = document.getElementById(containerId);
  if (!el) return;

  const me = await getMyProfile();
  if (!me || me.role !== 'admin') {
    el.textContent = 'Admins only.';
    return;
  }

  const rows = await getLoggedInProfiles();
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  el.innerHTML = `
    <table style="width:100%;border-collapse:collapse">
      <thead><tr>
        <th align="left">Name</th><th align="left">Email</th><th align="left">Role</th>
        <th align="left">Last login</th><th align="right">Logins</th>
      </tr></thead>
      <tbody>
        ${rows.map(r => `
          <tr>
            <td>${esc(r.full_name)}</td>
            <td>${esc(r.email)}</td>
            <td>${esc(r.role)}</td>
            <td>${new Date(r.last_login_at).toLocaleString()}</td>
            <td align="right">${r.login_count}</td>
          </tr>`).join('')}
      </tbody>
    </table>`;
}

// ---------- Optional: live updates when someone logs in ----------
// Enable Realtime for the table: Dashboard > Database > Replication > login_events
function watchLogins(onLogin) {
  return sb
    .channel('login-watch')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'login_events' },
        (payload) => onLogin(payload.new))
    .subscribe();
}
