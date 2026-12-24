window.addEventListener('DOMContentLoaded', () => {
  function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const seconds = now.getSeconds().toString().padStart(2, '0');
    const day = now.toLocaleString('en-us', { weekday: 'long' });
    const date = now.toLocaleDateString();
    const time = `${hours % 12 || 12}:${minutes}:${seconds} ${hours >= 12 ? 'PM' : 'AM'}`;
    document.getElementById('clock').innerHTML = `
      <span class="clock-time">🕒 ${time}</span>
      <span class="clock-day">${day}</span>
      <span class="clock-date">${date}</span>
    `;
  }
  updateClock();
  setInterval(updateClock, 1000);
});

// No configs/config.js means demo mode. See configs/config.example.js.
const CONFIG = window.CONFIG || { DEMO_MODE: true };
const DEMO_MODE = CONFIG.DEMO_MODE;
const REFRESH_MS = DEMO_MODE ? 3000 : 30000;

// Assumptions behind the water and CO2 numbers.
const LITRES_PER_OVERWATERING = 1;
const KG_CO2_PER_LITRE = 0.298 / 1000; // 0.298 kg per cubic metre. Original source not kept, see README

let soilChart = null;
let lightChart = null;
let totalOverWaterEvents = 0;
let lastEntryId = 0;
let wasOverWatered = false;

const simulator = DEMO_MODE ? createSimulator() : null;

// The only place that knows where the readings come from.
async function getFeeds() {
  if (DEMO_MODE) return simulator.read().feeds;

  const key = CONFIG.READ_API_KEY ? `&api_key=${CONFIG.READ_API_KEY}` : '';
  const response = await fetch(`https://api.thingspeak.com/channels/${CONFIG.CHANNEL_ID}/feeds.json?results=20${key}`);
  if (!response.ok) throw new Error(`ThingSpeak returned ${response.status}`);
  return (await response.json()).feeds;
}

// A missing reading becomes a gap in the chart, not a false 0%.
function toReading(value) {
  const number = parseFloat(value);
  return Number.isNaN(number) ? null : number;
}

async function fetchSensorData() {
  try {
    const feeds = await getFeeds();

    const timestamps = [];
    const soilData = [];
    const lightData = [];

    let latestLightWarning = 0;
    let latestOverWaterWarning = 0;

    feeds.forEach(feed => {
      const dateObj = new Date(feed.created_at);
      const timestamp = `${dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}, ${dateObj.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true })}`;
      timestamps.push(timestamp);
      soilData.push(toReading(feed.field1));
      lightData.push(toReading(feed.field2));
    });

    if (feeds.length > 0) {
      const latest = feeds[feeds.length - 1];
      latestLightWarning = parseInt(latest.field3) || 0;
      latestOverWaterWarning = parseInt(latest.field4) || 0;
    }

    updateCharts(timestamps, soilData, lightData);
    updateWarnings(latestLightWarning, latestOverWaterWarning);
    updateImpactStats(feeds);
  } catch (error) {
    console.error('Error fetching data:', error);
    const warningBox = document.getElementById('warningBox');
    warningBox.style.display = 'block';
    warningBox.textContent = 'Could not load sensor data. Check the channel ID and key in configs/config.js.';
  }
}

function updateCharts(timestamps, soilData, lightData) {
  // Chart.js allows one chart per canvas, so later refreshes reuse it.
  if (soilChart) {
    refreshChart(soilChart, timestamps, soilData);
    refreshChart(lightChart, timestamps, lightData);
    return;
  }

  const soilCtx = document.getElementById('soilChart').getContext('2d');
  const lightCtx = document.getElementById('lightChart').getContext('2d');

  soilChart = new Chart(soilCtx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [{
        label: 'Soil Moisture',
        data: soilData,
        borderColor: '#76ff03',
        backgroundColor: 'rgba(118, 255, 3, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: chartOptions()
  });

  lightChart = new Chart(lightCtx, {
    type: 'line',
    data: {
      labels: timestamps,
      datasets: [{
        label: 'Light Level',
        data: lightData,
        borderColor: '#ffc107',
        backgroundColor: 'rgba(255, 193, 7, 0.2)',
        fill: true,
        tension: 0.4
      }]
    },
    options: chartOptions()
  });
}

function refreshChart(chart, timestamps, values) {
  chart.data.labels = timestamps;
  chart.data.datasets[0].data = values;
  chart.update();
}

function chartOptions() {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#fff'
        }
      }
    },
    scales: {
      x: {
        ticks: {
          color: '#fff'
        },
        title: {
          color: '#fff'
        }
      },
      y: {
        min: 0,
        max: 100,
        ticks: {
          color: '#fff'
        },
        title: {
          color: '#fff'
        }
      }
    }
  };
}

function updateWarnings(lightWarning, overWaterWarning) {
  const warningBox = document.getElementById('warningBox');

  if (lightWarning) {
    warningBox.style.display = 'block';
    warningBox.innerHTML = "⚠️ Excess light detected! It can damage your plants. Consider adjusting the lighting.";
  } else if (overWaterWarning) {
    warningBox.style.display = 'block';
    warningBox.innerHTML = "⚠️ Overwatering detected! Excess water usage is leading to higher carbon emissions and damaging plants. Reduce watering to save plants and resources!";
  } else {
    warningBox.style.display = 'none';
  }
}

// Count each overwatering once, when the flag turns on, instead of on every refresh.
function updateImpactStats(feeds) {
  feeds.forEach(feed => {
    if (feed.entry_id <= lastEntryId) return;
    const isOverWatered = parseInt(feed.field4) === 1;
    if (isOverWatered && !wasOverWatered) totalOverWaterEvents++;
    wasOverWatered = isOverWatered;
    lastEntryId = feed.entry_id;
  });

  const litresWasted = totalOverWaterEvents * LITRES_PER_OVERWATERING;
  const gramsCo2 = litresWasted * KG_CO2_PER_LITRE * 1000;

  document.getElementById('overwaterEvents').innerText = totalOverWaterEvents;
  document.getElementById('litresWasted').innerText = litresWasted;
  document.getElementById('co2Wasted').innerText = gramsCo2.toFixed(2);
}

document.getElementById('demoBanner').hidden = !DEMO_MODE;
fetchSensorData();
setInterval(fetchSensorData, REFRESH_MS);
