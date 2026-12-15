import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe';

export async function POST(request: NextRequest) {
  try {
    const {
      opticaId,
      userEmail,
      userId,
      billingCycle = 'monthly'
    } = await request.json();

    if (!opticaId || !userEmail) {
      return NextResponse.json(
        { error: 'opticaId y userEmail son requeridos' },
        { status: 400 }
      );
    }

    // Precio de la póliza según ciclo de facturación
    const polizaPriceMap: Record<string, string | undefined> = {
      monthly: process.env.STRIPE_PRICE_POLIZA_MONTHLY,
      yearly: process.env.STRIPE_PRICE_POLIZA_YEARLY,
    };

    const polizaPriceId = polizaPriceMap[billingCycle];

    if (!polizaPriceId) {
      return NextResponse.json(
        { error: `No hay precio configurado para póliza ciclo=${billingCycle}. Revisa las variables de entorno.` },
        { status: 500 }
      );
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:3000');

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: [
        { price: polizaPriceId, quantity: 1 },
      ],
      success_url: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}&opticaId=${opticaId}&billingCycle=${billingCycle}&polizaOnly=true`,
      cancel_url: `${baseUrl}/checkout/cancel`,
      metadata: {
        opticaId,
        userId: userId || '',
        billingCycle,
        polizaOnly: 'true',
      },
      customer_email: userEmail,
      client_reference_id: opticaId,
    });

    return NextResponse.json({ url: checkoutSession.url, sessionId: checkoutSession.id });
  } catch (error: any) {
    console.error('Error creando sesión de Stripe para póliza:', error);
    return NextResponse.json(
      { error: error.message || 'Error al crear sesión de pago' },
      { status: 500 }
    );
  }
}