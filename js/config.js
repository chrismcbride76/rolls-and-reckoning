// =====================================================================
//  ROLLS & RECKONING — personal configuration
//  Edit this file to change names, colors, the card message, and photos.
// =====================================================================
window.CONFIG = {
  title: 'ROLLS & RECKONING',
  playerName: 'Ryan',
  from: 'Dad',

  // Ryan's look: dirty-blonde medium hair, technical fleece (R1-style) hoodie
  ryan: {
    colors: {
      hair: '#c4a465', hairDark: '#8f7440', skin: '#f2c9a3', eye: '#2b2b33',
      hood: '#2f5d8c', hoodLight: '#4a7fb5', hoodDark: '#1f4166', zip: '#d9e2ec',
      pants: '#3a3d4a', pantsDark: '#2a2c36', shoe: '#1d1d22', sole: '#e8e8e8'
    }
  },

  // The cats. Circe = 9 lb (chonky), Aspen = 7 lb (sleek).
  // Change these colors to match the real cats!
  cats: {
    circe: { name: 'Circe', weight: 9, body: '#6b6b73', dark: '#45454c', light: '#c9c9cf', eye: '#9be36b', nose: '#e39aa6' },
    aspen: { name: 'Aspen', weight: 7, body: '#d9a35b', dark: '#a8743a', light: '#f5e2c4', eye: '#5fb8e8', nose: '#e39aa6' }
  },

  // People who appear in the game
  people: {
    mom:     { name: 'Mom',     height: 21, hair: '#7a5230', hairStyle: 'long',     shirt: '#b0413e', pants: '#34495e', skin: '#f2c9a3' },
    dad:     { name: 'Dad',     height: 23, hair: '#6b5332', hairStyle: 'short',    shirt: '#3f6e3a', pants: '#2c3e50', skin: '#f2c9a3' },
    lillian: { name: 'Lillian', height: 19, hair: '#b08a52', hairStyle: 'long',     shirt: '#8e5ea2', pants: '#2c3e50', skin: '#f2c9a3' },
    ellen:   { name: 'Ellen',   height: 14, hair: '#d4b06a', hairStyle: 'ponytail', shirt: '#e86f9a', pants: '#5a4b8a', skin: '#f2c9a3' },
    jacob:   { name: 'Jacob "Sidepiece"', short: 'Sidepiece', height: 22, hair: '#3b2a1e', hairStyle: 'short', shirt: '#d35400', pants: '#2c3e50', skin: '#e8b88f' },
    ashlynn: { name: 'Ashlynn', height: 20, hair: '#5a3b24', hairStyle: 'ponytail', shirt: '#16a085', pants: '#34495e', skin: '#f2c9a3' }
  },

  // ---------------- THE CHRISTMAS CARD ----------------
  card: {
    heading: 'Merry Christmas, Ryan!',
    paragraphs: [
      'You made it through all five worlds — and honestly, I never doubted you for a second.',
      "Watching you grow up has been one of the best parts of my life. You're smart, you're funny, you work hard at the things you care about, and you're a great big brother to Lillian and Ellen (even when they drive you crazy).",
      "No matter how hard a level gets — in a game or in life — you never have to face it alone. I'm always in your corner.",
      "I'm so proud of you, and I love you more than you know. (More than you love rolls. And that's saying something.)",
      'Merry Christmas, buddy.'
    ],
    signoff: 'Love, Dad',
    // Put 3–5 photos in the /photos folder and list them here, e.g. 'photos/1.jpg'
    photos: [
      // 'photos/1.jpg',
      // 'photos/2.jpg',
      // 'photos/3.jpg'
    ]
  }
};
