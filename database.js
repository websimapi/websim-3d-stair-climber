import * as THREE from 'three';
import { animateCharacterUp } from './character.js';

// Realtime setup
const room = new WebsimSocket();

// Define color unlocks
const STAIR_COLORS = [
  { steps: 0, color: 0xDDAA77, name: "Wood" },
  { steps: 5, color: 0xC0C0C0, name: "Silver" },
  { steps: 10, color: 0xFFD700, name: "Gold" },
  { steps: 20, color: 0x00FFFF, name: "Diamond" },
  { steps: 50, color: 0xFF00FF, name: "Amethyst" }
];

// Initialize the realtime connection and set up subscriptions
export async function initializeRealtime(updateCallback) {
  await room.initialize();

  console.log("Initialized room, client ID:", room.clientId);
  console.log("Current peers:", room.peers);

  // Subscribe to presence updates
  room.subscribePresence((presence) => {
    console.log("Presence update:", presence);
    updateCallback(presence);
  });

  // Save scores when disconnecting
  window.addEventListener('beforeunload', saveScoreOnLeave);

  // Initialize player's presence if it doesn't exist
  setTimeout(initializePlayer, 500);
  
  // Load all saved staircases from database for offline users
  setTimeout(() => {
    console.log("Loading all saved staircases...");
    loadAllSavedStaircases(updateCallback);
  }, 1000);
}

// Load all saved staircases from database
async function loadAllSavedStaircases(updateCallback) {
  try {
    // Get all stair climber records from database
    const allClimbers = await room.collection('stair_climber').getList();
    console.log("All database records:", allClimbers);
    
    // Create a merged state that includes both online and offline users
    const mergedState = {...room.presence};
    
    // Add offline users from database
    for (const climber of allClimbers) {
      // Skip if user is already online (their data is in presence)
      if (Object.values(room.presence).some(p => p.username === climber.username)) {
        console.log(`Skipping ${climber.username} as they are already online`);
        continue;
      }
      
      console.log(`Adding offline user ${climber.username} with ${climber.steps} steps`);
      
      // Create a virtual presence entry for this offline user
      const virtualClientId = 'offline-' + climber.id;
      mergedState[virtualClientId] = {
        username: climber.username,
        steps: climber.steps,
        stairColor: getUnlockedColorForSteps(climber.steps),
        isOffline: true
      };
    }
    
    console.log("Merged state with offline users:", mergedState);
    
    // Update UI with combined online and saved offline users
    updateCallback(mergedState);
  } catch (error) {
    console.error("Error loading saved staircases:", error);
  }
}

// Initialize player presence
async function initializePlayer() {
  // Wait for the client username to be available
  if (!room.peers[room.clientId]?.username) {
    console.log("Username not available yet, retrying in 500ms...");
    setTimeout(initializePlayer, 500);
    return;
  }
  
  // Load previous score from database if exists
  await loadPreviousScore();
}

// Load previous score from database
async function loadPreviousScore() {
  try {
    const username = room.peers[room.clientId]?.username;
    if (!username) {
      console.log("Username not available yet, waiting...");
      setTimeout(loadPreviousScore, 500);
      return;
    }
    
    const climbers = await room.collection('stair_climber').filter({ username }).getList();
    console.log(`Found ${climbers.length} records for user ${username}:`, climbers);
    
    // If we have a previous score, use it
    if (climbers.length > 0) {
      const previousScore = Math.max(...climbers.map(c => c.steps || 0));
      console.log(`Using previous score: ${previousScore} steps for ${username}`);
      
      // Update presence with the previous score
      room.updatePresence({
        username,
        steps: previousScore,
        stairColor: getUnlockedColorForSteps(previousScore)
      });
      
      // Animated character up to show continuity
      setTimeout(() => animateCharacterUp(room.clientId), 500);
    } else {
      // No previous score, start fresh
      console.log(`No previous score found for ${username}, starting fresh`);
      room.updatePresence({
        username,
        steps: 0,
        stairColor: getUnlockedColorForSteps(0)
      });
    }
  } catch (error) {
    console.error("Error loading previous score:", error);
    
    // Initialize with default values on error
    room.updatePresence({
      username: room.peers[room.clientId]?.username,
      steps: 0,
      stairColor: getUnlockedColorForSteps(0)
    });
  }
}

// Save score to database when leaving
async function saveScoreOnLeave() {
  try {
    const currentSteps = room.presence[room.clientId]?.steps || 0;
    const username = room.peers[room.clientId]?.username;
    
    console.log(`Saving score for ${username}: ${currentSteps} steps`);
    
    if (currentSteps > 0) {
      // Get any existing records for this user
      const existingRecords = await room.collection('stair_climber').filter({ username }).getList();
      console.log(`Found ${existingRecords.length} existing records for ${username}:`, existingRecords);
      
      // Create a new record with the current score
      const newRecord = await room.collection('stair_climber').create({
        username,
        steps: currentSteps,
        timestamp: new Date().toISOString()
      });
      console.log(`Created new record:`, newRecord);
      
      // Delete old records for this user
      for (const record of existingRecords) {
        console.log(`Deleting old record ID: ${record.id}`);
        await room.collection('stair_climber').delete(record.id);
      }
    }
  } catch (error) {
    console.error("Error saving score:", error);
  }
}

// Handle space press to climb stairs
export async function handleSpacePress() {
  try {
    // Get current steps from presence
    const currentSteps = room.presence[room.clientId]?.steps || 0;
    
    // Increment steps by 1
    const newSteps = currentSteps + 1;
    
    // Update presence with new step count and unlock new stair color if available
    room.updatePresence({
      steps: newSteps,
      stairColor: getUnlockedColorForSteps(newSteps)
    });
    
    // Animate character
    animateCharacterUp(room.clientId);
  } catch (error) {
    console.error("Error updating presence:", error);
  }
}

// Get the highest color tier unlocked for a given step count
export function getUnlockedColorForSteps(steps) {
  let unlockedColor = STAIR_COLORS[0].color; // Default color
  
  for (const tier of STAIR_COLORS) {
    if (steps >= tier.steps) {
      unlockedColor = tier.color;
    } else {
      break;
    }
  }
  
  return unlockedColor;
}

// Get color name for display
export function getColorNameForSteps(steps) {
  let colorName = STAIR_COLORS[0].name;
  
  for (const tier of STAIR_COLORS) {
    if (steps >= tier.steps) {
      colorName = tier.name;
    } else {
      break;
    }
  }
  
  return colorName;
}

// Get all color tiers for UI display
export function getColorTiers() {
  return STAIR_COLORS;
}

// Update leaderboard UI
export function updateLeaderboard(presence) {
  const leaderboardEl = document.getElementById('leaderboard-list');
  leaderboardEl.innerHTML = '';

  // Convert presence object to array for sorting
  const climbers = Object.entries(presence).map(([clientId, data]) => ({
    id: clientId,
    username: data.username || room.peers[clientId]?.username,
    steps: data.steps || 0,
    isCurrentUser: clientId === room.clientId
  }));

  // Sort by steps (descending)
  const sortedClimbers = climbers.sort((a, b) => b.steps - a.steps);

  sortedClimbers.forEach(climber => {
    const listItem = document.createElement('li');
    
    // Avatar
    const avatar = document.createElement('img');
    avatar.src = `https://images.websim.ai/avatar/${climber.username}`;
    avatar.alt = climber.username;
    avatar.className = 'avatar';
    
    // User info
    const userInfo = document.createElement('div');
    const colorName = getColorNameForSteps(climber.steps);
    userInfo.textContent = `${climber.username}: ${climber.steps} steps (${colorName})`;
    
    // Add highlight for current user
    if (climber.isCurrentUser) {
      listItem.style.backgroundColor = 'rgba(255, 215, 0, 0.3)';
      listItem.style.fontWeight = 'bold';
    }
    
    listItem.appendChild(avatar);
    listItem.appendChild(userInfo);
    leaderboardEl.appendChild(listItem);
  });
  
  // Add color unlocks section to leaderboard
  updateColorUnlocks();
}

// Update color unlocks display
function updateColorUnlocks() {
  // Remove existing unlocks section if it exists
  let unlocksSection = document.getElementById('color-unlocks');
  if (!unlocksSection) {
    unlocksSection = document.createElement('div');
    unlocksSection.id = 'color-unlocks';
    document.getElementById('leaderboard').appendChild(unlocksSection);
  } else {
    unlocksSection.innerHTML = '';
  }
  
  // Add title
  const title = document.createElement('h3');
  title.textContent = 'Color Unlocks';
  unlocksSection.appendChild(title);
  
  // Add color tiers
  const currentSteps = room.presence[room.clientId]?.steps || 0;
  const list = document.createElement('ul');
  list.className = 'unlocks-list';
  
  STAIR_COLORS.forEach(tier => {
    const item = document.createElement('li');
    const colorSwatch = document.createElement('span');
    colorSwatch.className = 'color-swatch';
    colorSwatch.style.backgroundColor = '#' + tier.color.toString(16).padStart(6, '0');
    
    const text = document.createElement('span');
    text.textContent = `${tier.name}: ${tier.steps} steps`;
    
    if (currentSteps >= tier.steps) {
      item.classList.add('unlocked');
      text.textContent += ' ';
    } else {
      item.classList.add('locked');
    }
    
    item.appendChild(colorSwatch);
    item.appendChild(text);
    list.appendChild(item);
  });
  
  unlocksSection.appendChild(list);
}