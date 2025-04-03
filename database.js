import { CLIMBER_TYPE, characters } from './main.js';
import { animateCharacterUp } from './character.js';

// Database setup
const room = new WebsimSocket();

// Initialize the database and set up subscriptions
export function initializeDatabase(updateCallback) {
  // Subscribe to climber updates
  room.collection(CLIMBER_TYPE).subscribe(climbers => {
    // Mark which record belongs to the current user
    climbers.forEach(climber => {
      if (climber.username === room.username) {
        climber.isMyRecord = true;
      }
    });
    
    // Call the callback function with updated climbers
    updateCallback(climbers);
  });

  // Initialize the player record if it doesn't exist
  initializePlayer();
}

// Initialize player record if it doesn't exist
async function initializePlayer() {
  const climbers = room.collection(CLIMBER_TYPE).getList();
  const myClimber = climbers.find(climber => climber.username === room.username);
  
  if (!myClimber) {
    try {
      await room.collection(CLIMBER_TYPE).create({ steps: 0 });
    } catch (error) {
      console.error("Error creating initial climber record:", error);
    }
  }
}

// Handle space press to climb stairs
export async function handleSpacePress() {
  try {
    // Get current user's climber record
    const climbers = room.collection(CLIMBER_TYPE).getList();
    const myClimber = climbers.find(climber => climber.username === room.username);
    
    if (myClimber) {
      // Update existing record
      const newSteps = myClimber.steps + 1;
      await room.collection(CLIMBER_TYPE).update(myClimber.id, { steps: newSteps });
      
      // Animate character
      if (characters.has(myClimber.id)) {
        animateCharacterUp(myClimber.id);
      }
    } else {
      // Create new record
      await room.collection(CLIMBER_TYPE).create({ steps: 1 });
    }
  } catch (error) {
    console.error("Error updating climber record:", error);
  }
}

// Update leaderboard UI
export function updateLeaderboard(climbers) {
  const leaderboardEl = document.getElementById('leaderboard-list');
  leaderboardEl.innerHTML = '';

  // Sort by steps (descending)
  const sortedClimbers = [...climbers].sort((a, b) => b.steps - a.steps);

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
    if (climber.username === room.username) {
      listItem.style.backgroundColor = 'rgba(255, 215, 0, 0.3)';
      listItem.style.fontWeight = 'bold';
    }
    
    listItem.appendChild(avatar);
    listItem.appendChild(userInfo);
    leaderboardEl.appendChild(listItem);
  });
}

