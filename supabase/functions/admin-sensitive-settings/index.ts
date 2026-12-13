import { createClient } from 'npm:@supabase/supabase-js@2.98.0';
import { createSensitiveSettingsHandler } from '../_shared/sensitive-admin-settings.js';

const url = Deno.env.get('SUPABASE_URL');
const secret = Deno.env.get('SUPABASE_SECRET_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const publishable = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || Deno.env.get('SUPABASE_ANON_KEY');
const auth = {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false};

Deno.serve(createSensitiveSettingsHandler((token: string) => {
  if (!url || !secret || !publishable) throw new Error('Missing Supabase configuration');
  return {
    caller: createClient(url, publishable, {auth, global: {headers: {Authorization: 'Bearer ' + token}}}),
    fresh: createClient(url, publishable, {auth}),
    admin: createClient(url, secret, {auth}),
  };
}));
