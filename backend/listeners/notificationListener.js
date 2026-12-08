import parcelEvents from '../events/parcelEvents.js';

parcelEvents.on('parcel-booked', async ({ trackingId, destinationCity, email }) => {
  try {
    console.log(
      `[NOTIFY] start ${new Date().toISOString()} trackingId=${trackingId} destination=${destinationCity} email=${email}`
    );
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[NOTIFY] done ${new Date().toISOString()} trackingId=${trackingId}`);
  } catch (err) {
    console.error(`[NOTIFY] error ${new Date().toISOString()}:`, err.message);
  }
});

parcelEvents.on('error', (err) => {
  console.error('[NOTIFY] listener error:', err.message);
});
