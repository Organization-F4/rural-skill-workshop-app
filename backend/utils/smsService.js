// PRJ-A65E-0059: SMS gateway integration
// If TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_FROM are set in .env,
// SMS is sent through Twilio's REST API. Otherwise it is simulated (console log).
const sendSMS = async ({ to, message }) => {
  if (!to) {
    console.log('📱 [SMS SKIPPED] User ka phone number nahi hai.');
    return { skipped: true };
  }

  const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: authToken, TWILIO_FROM: from } = process.env;

  if (!sid || !authToken || !from) {
    console.log('📱 [SIMULATED SMS]');
    console.log(`   To: ${to}`);
    console.log(`   Message: ${message}`);
    return { simulated: true };
  }

  try {
    const body = new URLSearchParams({ To: to, From: from, Body: message });
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: 'Basic ' + Buffer.from(`${sid}:${authToken}`).toString('base64'),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    });
    if (!res.ok) throw new Error(`Twilio HTTP ${res.status}`);
    console.log(`📱 SMS sent to ${to}`);
    return { sent: true };
  } catch (err) {
    console.log('📱 SMS failed:', err.message);
    return { error: err.message };
  }
};

module.exports = { sendSMS };
