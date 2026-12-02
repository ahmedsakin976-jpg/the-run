import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://ajvsfieahqmrhhxbienh.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_ddbdofhoDY2bvHF876WLSg_2pUJzYnj";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
