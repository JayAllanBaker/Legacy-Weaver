
export interface Week {
  id: number;
  title: string;
  description: string;
  prompts: string[];
}

export const weeks: Week[] = [
  {
    id: 1,
    title: "The Why and the Basics",
    description: "Start with the foundations of who you are and why you're telling this story.",
    prompts: [
      "Why do you want to leave this legacy?",
      "What do you hope your kids and grandkids feel when they read it?",
      "What is your full name, nicknames, birthday, and where were you born?",
      "Tell us about your parents and grandparents, and where they came from."
    ]
  },
  {
    id: 2,
    title: "Childhood Home and Early Memories",
    description: "Take us back to the beginning of your journey.",
    prompts: [
      "Describe your first home and neighborhood.",
      "Who was your best childhood friend and what did you do together?",
      "Tell us about the first time you remember feeling proud.",
      "Share a hard moment as a kid and what it taught you."
    ]
  },
  {
    id: 3,
    title: "School and Growing Up",
    description: "The formative years of education and adolescence.",
    prompts: [
      "What were you like in elementary and high school?",
      "Tell us about a teacher who changed you.",
      "Describe a time you got in trouble and what you learned.",
      "What was your first job and what did it teach you about people?"
    ]
  },
  {
    id: 4,
    title: "Family Stories and Traditions",
    description: "The culture and habits of your family life.",
    prompts: [
      "What were your family rules and routines?",
      "Describe holidays and what made them special.",
      "Tell us about the funnest family trip.",
      "Is there a family saying or habit you still carry?"
    ]
  },
  {
    id: 5,
    title: "Becoming an Adult",
    description: "Stepping out into the world on your own.",
    prompts: [
      "When was the moment you first felt like an adult?",
      "What was the biggest risk you took in your 20s?",
      "Tell us about a time you failed and what you did next.",
      "Describe a time you surprised yourself."
    ]
  },
  {
    id: 6,
    title: "Love Story and Marriage",
    description: "Partnership, romance, and commitment.",
    prompts: [
      "How did you meet your spouse?",
      "What made you choose them?",
      "Tell us about the hardest season and how you made it through.",
      "What do you want your family to know about real love?"
    ]
  },
  {
    id: 7,
    title: "Becoming a Dad",
    description: "The journey of parenthood.",
    prompts: [
      "What did you feel when you found out you were having kids?",
      "Share your favorite memory with each child.",
      "Is there something you wish you did differently as a dad?",
      "What do you hope each child carries forward?"
    ]
  },
  {
    id: 8,
    title: "Work, Calling, and Character",
    description: "Your professional life and the values that drove it.",
    prompts: [
      "Tell us about your first real career chapter.",
      "What was your biggest lesson from work?",
      "Share a story where integrity mattered.",
      "What are you most proud of building?"
    ]
  },
  {
    id: 9,
    title: "Money, Hardship, and Resilience",
    description: "Lessons learned through financial ups and downs.",
    prompts: [
      "What was your first money lesson?",
      "What was your best financial decision and your worst?",
      "Describe a season when things were tight.",
      "What would you want your kids to do differently regarding money?"
    ]
  },
  {
    id: 10,
    title: "Faith, Beliefs, and Values",
    description: "The spiritual and moral compass of your life.",
    prompts: [
      "What do you believe and why?",
      "What values are non-negotiable for you?",
      "What have you changed your mind about over time?",
      "What do you hope your family stands for?"
    ]
  },
  {
    id: 11,
    title: "Health, Aging, and Regrets",
    description: "Reflections on the physical journey and wisdom gained.",
    prompts: [
      "What have you learned about taking care of yourself?",
      "What is your biggest regret and what do you wish you did sooner?",
      "What are you grateful you did right?",
      "What do you want your grandkids to remember about you?"
    ]
  },
  {
    id: 12,
    title: "The Legacy Letter",
    description: "Final words and enduring wisdom.",
    prompts: [
      "Write a letter to your spouse.",
      "Write a letter to each child.",
      "Write a letter to your grandkids.",
      "Complete this sentence: 'If you only remember 10 things from me, let them be these...'"
    ]
  }
];
