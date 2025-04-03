import { animateCharacterUp } from './character.js';

// Realtime setup
const room = new WebsimSocket();

// Initialize the realtime connection and set up subscriptions
export async function initializeRealtime(updateCallback) {
  await room.initialize();

  // Subscribe to presence updates
  room.subscribePresence((presence) => {
    updateCallback(presence);
  });

  // Initialize player's presence if it doesn't exist
  initializePlayer();
}

// Initialize player presence
async function initializePlayer() {
  // Set initial presence with steps = 0
  room.updatePresence({
    username: room.peers[room.clientId]?.username,
    steps: 0
  });
}

// Handle space press to climb stairs
export async function handleSpacePress() {
  try {
    // Get current steps from presence
    const currentSteps = room.presence[room.clientId]?.steps || 0;
    
    // Increment steps by 1
    const newSteps = currentSteps + 1;
    
    // Update presence with new step count
    room.updatePresence({
      steps: newSteps
    });
    
    // Animate character
    animateCharacterUp(room.clientId);
  } catch (error) {
    console.error("Error updating presence:", error);
  }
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
    userInfo.textContent = `${climber.username}: ${climber.steps} steps`;
    
    // Add highlight for current user
    if (climber.isCurrentUser) {
      listItem.style.backgroundColor = 'rgba(255, 215, 0, 0.3)';
      listItem.style.fontWeight = 'bold';
    }
    
    listItem.appendChild(avatar);
    listItem.appendChild(userInfo);
    leaderboardEl.appendChild(listItem);
  });
}