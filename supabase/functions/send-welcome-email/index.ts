import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface WelcomeEmailPayload {
  email: string;
  name: string;
}

const getWelcomeEmailHTML = (name: string) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Zentro</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <div style="background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%); padding: 40px 20px; text-align: center;">
      <div style="background-color: white; width: 60px; height: 60px; border-radius: 12px; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
        <span style="font-size: 32px; font-weight: bold; color: #2563eb;">Z</span>
      </div>
      <h1 style="color: white; margin: 0; font-size: 32px;">Welcome to Zentro!</h1>
    </div>

    <div style="padding: 40px 30px;">
      <p style="font-size: 18px; color: #333; margin-bottom: 20px;">Hi ${name},</p>

      <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 20px;">
        Welcome to Zentro, your go-to marketplace for amazing products! We're thrilled to have you join our community of smart shoppers.
      </p>

      <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 30px;">
        Here's what you can do now:
      </p>

      <div style="background-color: #f8fafc; border-left: 4px solid #2563eb; padding: 20px; margin-bottom: 30px;">
        <ul style="margin: 0; padding-left: 20px; color: #555;">
          <li style="margin-bottom: 10px;">Browse thousands of products across multiple categories</li>
          <li style="margin-bottom: 10px;">Enjoy secure checkout and multiple payment options</li>
          <li style="margin-bottom: 10px;">Track your orders in real-time</li>
          <li style="margin-bottom: 10px;">Save your favorite items to your wishlist</li>
          <li>Get exclusive deals and discounts</li>
        </ul>
      </div>

      <div style="text-align: center; margin-bottom: 30px;">
        <a href="${Deno.env.get('SITE_URL') || 'http://localhost:5173'}"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
          Start Shopping
        </a>
      </div>

      <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 10px;">
        Need help? Our customer support team is here for you 24/7.
      </p>

      <p style="font-size: 16px; color: #555; line-height: 1.6;">
        Happy shopping!<br>
        <strong>The Zentro Team</strong>
      </p>
    </div>

    <div style="background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
      <div style="margin-bottom: 15px;">
        <a href="#" style="color: #2563eb; text-decoration: none; margin: 0 10px;">Terms</a>
        <span style="color: #cbd5e1;">|</span>
        <a href="#" style="color: #2563eb; text-decoration: none; margin: 0 10px;">Privacy</a>
        <span style="color: #cbd5e1;">|</span>
        <a href="#" style="color: #2563eb; text-decoration: none; margin: 0 10px;">Contact</a>
      </div>
      <p style="font-size: 14px; color: #64748b; margin: 0;">
        © ${new Date().getFullYear()} Zentro. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const { email, name }: WelcomeEmailPayload = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email is required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    if (!RESEND_API_KEY) {
      console.log("Email would be sent to:", email);
      console.log("RESEND_API_KEY not configured - email not sent");

      return new Response(
        JSON.stringify({
          message: "Email service not configured. In production, configure RESEND_API_KEY.",
          mock: true
        }),
        {
          status: 200,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Zentro <onboarding@resend.dev>",
        to: [email],
        subject: "Welcome to Zentro - Start Shopping Today!",
        html: getWelcomeEmailHTML(name || "there"),
      }),
    });

    if (!res.ok) {
      const error = await res.text();
      console.error("Resend API error:", error);
      throw new Error(`Failed to send email: ${error}`);
    }

    const data = await res.json();

    return new Response(
      JSON.stringify({ success: true, data }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error sending welcome email:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});