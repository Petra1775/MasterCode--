
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  // Handle browser CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      status: 200,
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405, headers: corsHeaders }
    );
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseServiceRoleKey = Deno.env.get(
    "SUPABASE_SERVICE_ROLE_KEY"
  );

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceRoleKey) {
    return Response.json(
      { error: "Supabase configuration is missing" },
      { status: 500, headers: corsHeaders }
    );
  }

  const authorization = req.headers.get("Authorization");

  if (!authorization) {
    return Response.json(
      { error: "User authentication failed" },
      { status: 401, headers: corsHeaders }
    );
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: authorization },
    },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return Response.json(
      { error: "User authentication failed" },
      { status: 401, headers: corsHeaders }
    );
  }

  const { error: progressError } =
    await supabase.rpc("delete_my_account");

  if (progressError) {
    console.error("Game data deletion failed:", progressError);

    return Response.json(
      { error: progressError.message },
      { status: 400, headers: corsHeaders }
    );
  }

  const supabaseAdmin = createClient(
    supabaseUrl,
    supabaseServiceRoleKey
  );

  const { error: deleteError } =
    await supabaseAdmin.auth.admin.deleteUser(user.id);

  if (deleteError) {
    console.error("Auth deletion failed:", deleteError);

    return Response.json(
      { error: deleteError.message },
      { status: 400, headers: corsHeaders }
    );
  }

  console.log("Auth user successfully deleted:", user.id);

  return Response.json(
    {
      success: true,
      message: "Account successfully deleted",
    },
    { status: 200, headers: corsHeaders }
  );
});
