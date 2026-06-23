// utils/usernameUtils.ts
export const generateFunUsername = () => {
    const adjectives = ['Lucky', 'Fast', 'Happy', 'Crazy', 'Sneaky', 'Magic', 'Golden', 'Cool'];
    const animals = ['Tiger', 'Panda', 'Falcon', 'Koala', 'Wolf', 'Penguin', 'Lion'];
    const number = Math.floor(Math.random() * 1000);
    return `${adjectives[Math.floor(Math.random() * adjectives.length)]}${animals[Math.floor(Math.random() * animals.length)]}${number}`;
  };