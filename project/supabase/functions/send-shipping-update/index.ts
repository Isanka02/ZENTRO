import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ShippingUpdatePayload {
  email: string;
  name: string;
  orderNumber: string;
  status: 'processing' | 'shipped' | 'delivered';
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: string;
}

const getStatusInfo = (status: string) => {
  switch (status) {
    case 'processing':
      return {
        title: 'Your Order is Being Processed',
        icon: '📦',
        color: '#2563eb',
        message: "We're preparing your order for shipment. You'll receive another update once it ships."
      };
    case 'shipped':
      return {
        title: 'Your Order Has Been Shipped!',
        icon: '🚚',
        color: '#7c3aed',
        message: "Your order is on its way! Track your package using the tracking number below."
      };
    case 'delivered':
      return {
        title: 'Your Order Has Been Delivered',
        icon: '✅',
        color: '#22c55e',
        message: "Your order has been successfully delivered. We hope you enjoy your purchase!"
      };
    default:
      return {
        title: 'Order Status Update',
        icon: '📬',
        color: '#64748b',
        message: "There's an update on your order."
      };
  }
};

const getShippingUpdateHTML = (payload: ShippingUpdatePayload) => {
  const statusInfo = getStatusInfo(payload.status);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Shipping Update - ${payload.orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <div style="background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%); padding: 40px 20px; text-align: center;">
      <div style="background-color: white; width: 60px; height: 60px; border-radius: 12px; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
        <span style="font-size: 32px; font-weight: bold; color: #2563eb;">Z</span>
      </div>
      <h1 style="color: white; margin: 0; font-size: 28px;">Shipping Update</h1>
    </div>

    <div style="padding: 40px 30px;">
      <div style="background-color: ${statusInfo.color}; color: white; padding: 25px; border-radius: 8px; text-align: center; margin-bottom: 30px;">
        <div style="font-size: 52px; margin-bottom: 15px;">${statusInfo.icon}</div>
        <div style="font-size: 20px; font-weight: 600; margin-bottom: 10px;">${statusInfo.title}</div>
        <div style="font-size: 14px; opacity: 0.95;">Order ${payload.orderNumber}</div>
      </div>

      <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Hi ${payload.name},</p>

      <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 30px;">
        ${statusInfo.message}
      </p>

      ${payload.trackingNumber ? `
      <div style="background-color: #f8fafc; padding: 25px; border-radius: 8px; margin-bottom: 25px; border-left: 4px solid ${statusInfo.color};">
        <h3 style="margin: 0 0 15px; color: #333; font-size: 16px;">Tracking Information</h3>
        <table style="width: 100%;">
          ${payload.carrier ? `
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Carrier:</td>
            <td style="padding: 8px 0; color: #333; font-weight: 600; text-align: right; font-size: 14px;">
              ${payload.carrier}
            </td>
          </tr>
          ` : ''}
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Tracking Number:</td>
            <td style="padding: 8px 0; color: #2563eb; font-weight: 600; text-align: right; font-size: 14px; word-break: break-all;">
              ${payload.trackingNumber}
            </td>
          </tr>
          ${payload.estimatedDelivery ? `
          <tr>
            <td style="padding: 8px 0; color: #64748b; font-size: 14px;">Estimated Delivery:</td>
            <td style="padding: 8px 0; color: #333; font-weight: 600; text-align: right; font-size: 14px;">
              ${new Date(payload.estimatedDelivery).toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </td>
          </tr>
          ` : ''}
        </table>
      </div>
      ` : ''}

      ${payload.status === 'shipped' ? `
      <div style="background-color: #eff6ff; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
        <h3 style="margin: 0 0 10px; color: #1e40af; font-size: 16px;">📍 Track Your Package</h3>
        <p style="margin: 0; color: #1e3a8a; font-size: 14px; line-height: 1.6;">
          Keep an eye on your package's journey! You can track it in real-time using your tracking number.
        </p>
      </div>
      ` : ''}

      ${payload.status === 'delivered' ? `
      <div style="background-color: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
        <h3 style="margin: 0 0 10px; color: #15803d; font-size: 16px;">💚 We'd Love Your Feedback</h3>
        <p style="margin: 0; color: #166534; font-size: 14px; line-height: 1.6;">
          How was your shopping experience? Your feedback helps us improve and serve you better.
        </p>
      </div>
      ` : ''}

      <div style="text-align: center; margin-bottom: 30px;">
        <a href="${Deno.env.get('SITE_URL') || 'http://localhost:5173'}/orders"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
          View Order Details
        </a>
      </div>

      <div style="border-top: 1px solid #e5e7eb; padding-top: 20px; margin-top: 30px;">
        <p style="font-size: 14px; color: #64748b; line-height: 1.6; margin: 0;">
          Questions about your order? Contact our support team at support@zentro.com or call us at +94 11 234 5678.
        </p>
      </div>
    </div>

    <div style="background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e5e7eb;">
      <p style="font-size: 14px; color: #64748b; margin: 0 0 15px;">
        © ${new Date().getFullYear()} Zentro. All rights reserved.
      </p>
    </div>
  </div>
</body>
</html>
`;
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const payload: ShippingUpdatePayload = await req.json();

    if (!payload.email || !payload.orderNumber || !payload.status) {
      return new Response(
        JSON.stringify({ error: "Email, order number, and status are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    if (!RESEND_API_KEY) {
      console.log("Shipping update would be sent to:", payload.email);
      console.log("Order number:", payload.orderNumber);
      console.log("Status:", payload.status);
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

    const statusInfo = getStatusInfo(payload.status);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Zentro Shipping <shipping@resend.dev>",
        to: [payload.email],
        subject: `${statusInfo.title} - Order ${payload.orderNumber}`,
        html: getShippingUpdateHTML(payload),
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
    console.error("Error sending shipping update:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});