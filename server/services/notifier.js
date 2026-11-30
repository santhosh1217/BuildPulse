/**
 * Google Chat Webhook Notifier for BuildPulse
 * Supports Google Chat Cards v2 and text fallback.
 */

export function formatTime(dateInput = new Date()) {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (isNaN(date.getTime())) {
    return String(dateInput || '');
  }
  // IST offset: +5:30 = 330 minutes
  const istOffset = 330 * 60 * 1000;
  const istDate = new Date(date.getTime() + istOffset);
  const dd = String(istDate.getUTCDate()).padStart(2, '0');
  const mm = String(istDate.getUTCMonth() + 1).padStart(2, '0');
  const yyyy = istDate.getUTCFullYear();
  let hours = istDate.getUTCHours();
  const ampm = hours >= 12 ? 'pm' : 'am';
  hours = hours % 12;
  hours = hours ? hours : 12;
  const hh = String(hours).padStart(2, '0');
  const min = String(istDate.getUTCMinutes()).padStart(2, '0');
  const ss = String(istDate.getUTCSeconds()).padStart(2, '0');
  return `${dd}-${mm}-${yyyy} ${hh}:${min}:${ss} ${ampm}`;
}

export async function sendGoogleChatNotification({
  webhookUrl,
  serviceName = 'Application',
  moduleName = '',
  targetUrl,
  homeUrl,
  previousBuildTime,
  newBuildTime,
  status = 'ok',
  latencyMs = 0,
  isTest = false,
  message = null
}) {
  if (!webhookUrl || !webhookUrl.trim()) {
    return {
      success: false,
      reason: 'No Google Chat webhook URL configured.'
    };
  }

  const openUrl = homeUrl || targetUrl;
  const formattedNow = formatTime();
  const formattedPrev = previousBuildTime || null;
  const formattedNew = newBuildTime || null;

  const modulePrefix = moduleName
    ? `[${moduleName.charAt(0).toUpperCase() + moduleName.slice(1)} | ${serviceName}]`
    : `[${serviceName}]`;

  let textFallback = '';
  let cardSection = null;

  if (isTest) {
    textFallback = `🔔 *BuildPulse Test Notification*\nWebhook connection to Google Chat is active and working properly!\n*Time:* ${formattedNow}\n*Service:* ${moduleName ? moduleName + ' | ' : ''}${serviceName}\n*Monitored URL:* ${targetUrl}`;
    cardSection = {
      cardId: `test-alert-${Date.now()}`,
      card: {
        header: {
          title: `🔔 ${modulePrefix} Test Alert`,
          subtitle: `Verified connectivity — ${formattedNow}`,
          imageUrl: 'https://cdn-icons-png.flaticon.com/512/190/190411.png',
          imageType: 'CIRCLE'
        },
        sections: [
          {
            header: 'Configuration Details',
            widgets: [
              { decoratedText: { topLabel: 'Module', text: `<b>${moduleName || 'N/A'}</b>` } },
              { decoratedText: { topLabel: 'Service Name', text: `<b>${serviceName}</b>` } },
              { decoratedText: { topLabel: 'Monitored Endpoint', text: `<b>${targetUrl}</b>` } },
              { decoratedText: { topLabel: 'Verified At', text: `${formattedNow}` } },
              {
                buttonList: {
                  buttons: [
                    {
                      text: `Open ${serviceName} UI`,
                      onClick: { openLink: { url: openUrl } }
                    }
                  ]
                }
              }
            ]
          }
        ]
      }
    };
  } else if (message) {
    textFallback = `ℹ️ *${modulePrefix} BuildPulse Info*\n${message}\n*Time:* ${formattedNow}`;
    cardSection = {
      cardId: `info-${Date.now()}`,
      card: {
        header: {
          title: `ℹ️ ${modulePrefix} Monitor Update`,
          subtitle: targetUrl
        },
        sections: [
          {
            widgets: [{ decoratedText: { text: message } }]
          }
        ]
      }
    };
  } else {
    // Deployment / BuildTime changed!
    textFallback = [
      `🚀 *${modulePrefix} New Deployment Detected!*`,
      `*Module:* ${moduleName || 'N/A'}`,
      `*Service:* ${serviceName}`,
      `*Target:* \`${targetUrl}\``,
      `*Previous Build Time:* \`${formattedPrev || 'Initial'}\``,
      `*New Build Time:* \`${formattedNew}\``,
      `*Endpoint Status:* \`${status}\``,
      `*Latency:* \`${latencyMs}ms\``,
      `*Detected At:* \`${formattedNow}\``
    ].join('\n');

    cardSection = {
      cardId: `deploy-${Date.now()}`,
      card: {
        header: {
          title: `🚀 ${modulePrefix} New Deployment Detected`,
          subtitle: `Build time updated on ${targetUrl}`,
          imageUrl: 'https://cdn-icons-png.flaticon.com/512/3281/3281329.png',
          imageType: 'CIRCLE'
        },
        sections: [
          {
            header: 'Deployment Details',
            widgets: [
              { decoratedText: { topLabel: 'Module', text: `<font color="#a78bfa"><b>${moduleName || 'N/A'}</b></font>` } },
              { decoratedText: { topLabel: 'Service Name', text: `<font color="#38bdf8"><b>${serviceName}</b></font>` } },
              { decoratedText: { topLabel: 'Previous Build Time', text: `<font color="#888888"><b>${formattedPrev || 'Initial Detection'}</b></font>` } },
              { decoratedText: { topLabel: 'New Build Time', text: `<font color="#10b981"><b>${formattedNew}</b></font>` } },
              { decoratedText: { topLabel: 'Endpoint Health & Latency', text: `Status: <b>${status}</b> • Response Time: <b>${latencyMs}ms</b>` } },
              { decoratedText: { topLabel: 'Detected At', text: `${formattedNow}` } },
              {
                buttonList: {
                  buttons: [
                    {
                      text: `Open ${serviceName} UI`,
                      onClick: { openLink: { url: openUrl } }
                    }
                  ]
                }
              }
            ]
          }
        ]
      }
    };
  }

  const payload = {
    text: textFallback,
    cardsV2: [cardSection]
  };

  try {
    const response = await fetch(webhookUrl.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      return {
        success: false,
        status: response.status,
        error: `Google Chat returned HTTP ${response.status}: ${errorText}`
      };
    }

    const responseData = await response.json().catch(() => ({}));
    return {
      success: true,
      data: responseData
    };
  } catch (err) {
    return {
      success: false,
      error: `Network error sending Google Chat webhook: ${err.message}`
    };
  }
}
