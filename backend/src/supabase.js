
const path = require('path');

// Carrega o arquivo .env localizado na pasta backend
require('dotenv').config({
  path: path.resolve(__dirname, '../.env')
});

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Configure SUPABASE_URL e SUPABASE_ANON_KEY no arquivo backend/.env'
  );
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

module.exports = supabase;
