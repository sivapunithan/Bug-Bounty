// One short recap per topic, shown before its first question. Edit freely, then restart the server.
// The keys must match the "topic" names in challenges.js. Keep each short enough to fit the projector.
export default {
  Variables: {
    line: 'A variable is a named box that holds a value.',
    code: `let city = "Madurai";
let age = 19;
city = "Chennai";
console.log(city, age);`,
    points: ['let creates a variable, = puts a value in it', 'Text goes in quotes, numbers do not', 'Pick a name that says what it holds'],
  },
  const: {
    line: 'const is for a value that stays the same.',
    code: `const college = "Arunachala";
const maxMarks = 100;
console.log(college, maxMarks);`,
    points: ['Use const when the value should not change', 'Use let when it will change', 'Read either one by writing its name'],
  },
  Operators: {
    line: 'Operators calculate with values.',
    code: `let a = 7;
console.log(a + 3); // 10
console.log(a * 3); // 21
console.log(a % 2); // 1`,
    points: ['+  -  *  /  do the maths', '%  gives the remainder after dividing', 'Brackets ( ) decide what is done first'],
  },
  Comparison: {
    line: 'A comparison answers true or false.',
    code: `console.log(10 > 5);   // true
console.log(10 === 5); // false
console.log(10 !== 5); // true`,
    points: ['>  <  >=  <=  compare size', '===  is equal,  !==  is not equal', 'A single  =  stores a value, it does not compare'],
  },
  'Logical operators': {
    line: 'Logical operators join or flip conditions.',
    code: `const sunny = true;
const free = false;
console.log(sunny && free); // false
console.log(sunny || free); // true
console.log(!sunny);        // false`,
    points: ['&&  needs both to be true', '||  needs at least one to be true', '!  flips true and false'],
  },
  'if else': {
    line: 'Run code only when a condition is true.',
    code: `const temp = 32;
if (temp > 35) {
  console.log("Very hot");
} else if (temp > 25) {
  console.log("Warm");
} else {
  console.log("Cool");
}`,
    points: ['The condition goes in ( )', 'The code to run goes in { }', 'else runs when nothing above was true'],
  },
  'for loop': {
    line: 'Use it when you know how many times to repeat.',
    code: `for (let i = 1; i <= 3; i++) {
  console.log("Round " + i);
}`,
    points: ['Start:  let i = 1  runs once', 'Check:  i <= 3  before every round', 'Change:  i++  after every round'],
  },
  'while loop': {
    line: 'It repeats as long as the condition stays true.',
    code: `let coins = 3;
while (coins > 0) {
  console.log("Play");
  coins--;
}`,
    points: ['The condition is checked before every round', 'Something inside must change, or it never stops', 'If it is false at the start, it never runs'],
  },
  'Loops with if': {
    line: 'Put an if inside a loop to decide what happens in each round.',
    code: `for (let i = 1; i <= 5; i++) {
  if (i === 3) {
    console.log("Three!");
  } else {
    console.log(i);
  }
}`,
    points: ['The loop repeats', 'The if is checked in every round', 'Close every { with a }'],
  },
};
