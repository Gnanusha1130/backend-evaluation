const express = require("express");
const axios = require("axios");
const https = require("https");
const requestLogger = require("./logging_middleware/logger.js");

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(requestLogger);

const apiClient = axios.create({
  httpsAgent: new https.Agent({
    rejectUnauthorized: false
  }),
  headers: {
    Authorization: "Bearer SfFuWg"
  }
});

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to the API"
  });
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    checkedAt: new Date().toLocaleString()
  });
});

function chooseBestTasks(tasks, maxHours) {
  const dp = Array(maxHours + 1).fill(0);
  const selected = Array.from({ length: maxHours + 1 }, () => []);

  for (const task of tasks) {
    const duration = task.Duration;
    const impact = task.Impact;

    for (let h = maxHours; h >= duration; h--) {
      const newImpact = dp[h - duration] + impact;

      if (newImpact > dp[h]) {
        dp[h] = newImpact;
        selected[h] = [...selected[h - duration], task];
      }
    }
  }

  return {
    totalImpact: dp[maxHours],
    selectedTasks: selected[maxHours]
  };
}

app.get("/vehicle-schedule", async (req, res) => {
  try {
    const depotResponse = await apiClient.get(
      "http://4.224.186.213/evaluation-service/depots"
    );

    const vehicleResponse = await apiClient.get(
      "http://4.224.186.213/evaluation-service/vehicles"
    );

    const depots = depotResponse.data.depots;
    const vehicles = vehicleResponse.data.vehicles;

    const schedules = depots.map((depot) => {
      const result = chooseBestTasks(vehicles, depot.MechanicHours);

      return {
        depotId: depot.ID,
        availableHours: depot.MechanicHours,
        usedHours: result.selectedTasks.reduce(
          (sum, task) => sum + task.Duration,
          0
        ),
        totalImpact: result.totalImpact,
        selectedTaskCount: result.selectedTasks.length,
        selectedTasks: result.selectedTasks
      };
    });

    res.json({
      success: true,
      message: "Vehicle maintenance schedule generated",
      schedules
    });
  } catch (error) {
    console.log("Error:", error.response?.status, error.response?.data || error.message);

    res.status(500).json({
      success: false,
      message: "An error occurred while fetching data",
      status: error.response?.status || null,
      details: error.response?.data || error.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});