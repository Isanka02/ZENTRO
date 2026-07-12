import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface OrderItem {
  product_name: string;
  quantity: number;
  price: number;
}

interface OrderConfirmationPayload {
  email: string;
  name: string;
  orderNumber: string;
  orderDate: string;
  items: OrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  shippingAddress: {
    fullName: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
  };
}

const getOrderConfirmationHTML = (payload: OrderConfirmationPayload) => {
  const itemsHTML = payload.items.map(item => `
    <tr>
      <td style="padding: 15px; border-bottom: 1px solid #e5e7eb;">
        <div style="font-weight: 600; color: #333; margin-bottom: 4px;">${item.product_name}</div>
        <div style="font-size: 14px; color: #64748b;">Qty: ${item.quantity}</div>
      </td>
      <td style="padding: 15px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #333; font-weight: 600;">
        Rs. ${(item.price * item.quantity).toLocaleString('en-LK', { minimumFractionDigits: 2 })}
      </td>
    </tr>
  `).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Confirmation - ${payload.orderNumber}</title>
</head>
<body style="margin: 0; padding: 0; font-family: Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff;">
    <div style="background: linear-gradient(135deg, #2563eb 0%, #7c3aed 100%); padding: 40px 20px; text-align: center;">
      <div style="background-color: white; width: 60px; height: 60px; border-radius: 12px; margin: 0 auto 20px; display: flex; align-items: center; justify-content: center;">
        <span style="font-size: 32px; font-weight: bold; color: #2563eb;">Z</span>
      </div>
      <h1 style="color: white; margin: 0; font-size: 28px;">Order Confirmed!</h1>
    </div>

    <div style="padding: 40px 30px;">
      <div style="background-color: #22c55e; color: white; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 30px;">
        <div style="font-size: 48px; margin-bottom: 10px;">✓</div>
        <div style="font-size: 18px; font-weight: 600;">Thank you for your order!</div>
      </div>

      <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Hi ${payload.name},</p>

      <p style="font-size: 16px; color: #555; line-height: 1.6; margin-bottom: 30px;">
        We've received your order and we're getting it ready. You'll receive a shipping confirmation email with tracking details once your items are on the way.
      </p>

      <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding-bottom: 10px;">
              <strong style="color: #333;">Order Number:</strong>
            </td>
            <td style="padding-bottom: 10px; text-align: right; color: #2563eb; font-weight: 600;">
              ${payload.orderNumber}
            </td>
          </tr>
          <tr>
            <td style="padding-bottom: 10px;">
              <strong style="color: #333;">Order Date:</strong>
            </td>
            <td style="padding-bottom: 10px; text-align: right; color: #555;">
              ${new Date(payload.orderDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </td>
          </tr>
        </table>
      </div>

      <h2 style="font-size: 20px; color: #333; margin-bottom: 15px; padding-bottom: 10px; border-bottom: 2px solid #2563eb;">
        Order Summary
      </h2>

      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        ${itemsHTML}
        <tr>
          <td style="padding: 15px; color: #64748b;">Subtotal</td>
          <td style="padding: 15px; text-align: right; color: #64748b;">
            Rs. ${payload.subtotal.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </td>
        </tr>
        <tr>
          <td style="padding: 15px; color: #64748b;">Tax</td>
          <td style="padding: 15px; text-align: right; color: #64748b;">
            Rs. ${payload.tax.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </td>
        </tr>
        <tr>
          <td style="padding: 15px; color: #64748b;">Shipping</td>
          <td style="padding: 15px; text-align: right; color: #64748b;">
            Rs. ${payload.shipping.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </td>
        </tr>
        <tr style="border-top: 2px solid #2563eb;">
          <td style="padding: 15px; font-size: 18px; font-weight: bold; color: #333;">Total</td>
          <td style="padding: 15px; text-align: right; font-size: 18px; font-weight: bold; color: #2563eb;">
            Rs. ${payload.total.toLocaleString('en-LK', { minimumFractionDigits: 2 })}
          </td>
        </tr>
      </table>

      <h2 style="font-size: 20px; color: #333; margin: 30px 0 15px; padding-bottom: 10px; border-bottom: 2px solid #2563eb;">
        Shipping Address
      </h2>

      <div style="background-color: #f8fafc; padding: 20px; border-radius: 8px; margin-bottom: 30px;">
        <p style="margin: 0 0 8px; color: #333; font-weight: 600;">${payload.shippingAddress.fullName}</p>
        <p style="margin: 0 0 4px; color: #555;">${payload.shippingAddress.address}</p>
        <p style="margin: 0; color: #555;">
          ${payload.shippingAddress.city}, ${payload.shippingAddress.state} ${payload.shippingAddress.zipCode}
        </p>
      </div>

      <div style="text-align: center; margin-bottom: 30px;">
        <a href="${Deno.env.get('SITE_URL') || 'http://localhost:5173'}/orders"
           style="display: inline-block; background-color: #2563eb; color: white; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 16px;">
          Track Your Order
        </a>
      </div>

      <p style="font-size: 14px; color: #64748b; line-height: 1.6; margin: 0;">
        If you have any questions about your order, please contact our customer support team.
      </p>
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
    const payload: OrderConfirmationPayload = await req.json();

    if (!payload.email || !payload.orderNumber) {
      return new Response(
        JSON.stringify({ error: "Email and order number are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

    if (!RESEND_API_KEY) {
      console.log("Order confirmation would be sent to:", payload.email);
      console.log("Order number:", payload.orderNumber);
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
        from: "Zentro Orders <orders@resend.dev>",
        to: [payload.email],
        subject: `Order Confirmation - ${payload.orderNumber}`,
        html: getOrderConfirmationHTML(payload),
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
    console.error("Error sending order confirmation:", error);

    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});