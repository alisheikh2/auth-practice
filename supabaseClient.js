require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_KEY in environment variables. Copy .env.example to .env and fill in your Supabase project values.');
}

const supabase = createClient(supabaseUrl, supabaseKey);

// supabase.auth.signOut() normally signs out whatever session the client
// has stored locally. On a stateless server there is no stored session —
// so for each logout request we build a short-lived client scoped to that
// user's own token (via the Authorization header) and sign out with it.
function signOutWithToken(token) {
  const scopedClient = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${token}` } }
  });

  return scopedClient.auth.signOut();
}

module.exports = { supabase, supabaseUrl, supabaseKey, signOutWithToken };
