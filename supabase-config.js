// supabase-config.js

// Reemplazá estos valores con los de tu proyecto de Supabase
const SUPABASE_URL = 'https://dejiwbnnunigxzdnftzj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_BSz-RFTbwVB9yBMbhCBC_w_octgHSda';

// Inicializamos el motor globalmente para usarlo en el resto de la página
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);