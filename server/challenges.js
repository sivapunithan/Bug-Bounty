// Edit this list to change the tasks. Restart the server afterwards.
// Students see "starter" with a box at each ___ and type their answer into it.
// "answers" fill the blanks in order; "extras" are wrong words the tests check are rejected.
// "cases" are the lines placed above the code. Students see the first one. The others are secret,
// so typing the expected output by hand does not pass.
// A task with a "solution" and no "starter" gives an empty editor: students write all the code.
export default [
  {
    topic: 'Variables',
    title: 'Say hello',
    task: 'Say hello to the person in name.',
    hint: 'A variable is written without quotes.',
    cases: ['const name = "Anu";', 'const name = "Ravi";'],
    starter: 'console.log("Hello " + ___);',
    answers: ['name'],
    extras: ['"name"', 'Anu'],
  },
  {
    topic: 'Variables',
    title: 'Total marks',
    task: 'maths is text. Print the total as a number.',
    hint: 'Which word turns text into a number?',
    cases: [`const maths = "40";
const science = 35;`, `const maths = "62";
const science = 20;`],
    starter: 'console.log(___(maths) + science);',
    answers: ['Number'],
    extras: ['String', 'Total'],
  },
  {
    topic: 'const',
    title: 'Room area',
    task: 'Find the area of the room and print it.',
    hint: 'Area is width times height. Times is *',
    cases: [`const width = 5;
const height = 4;`, `const width = 9;
const height = 3;`],
    starter: `const area = width ___ height;
console.log(___);`,
    answers: ['*', 'area'],
    extras: ['+', 'width'],
  },
  {
    topic: 'const',
    title: 'Add the tax',
    task: 'Keep the tax in a const, then print the price with tax.',
    hint: 'A value that never changes starts with const.',
    cases: ['const price = 200;', 'const price = 550;'],
    starter: `___ tax = 18;
console.log(price ___ tax);`,
    answers: ['const', '+'],
    extras: ['-', 'tax'],
  },
  {
    topic: 'Operators',
    title: 'What is left',
    task: 'Print what is left when n is divided by 5.',
    hint: 'The remainder sign is %',
    cases: ['const n = 17;', 'const n = 33;'],
    starter: 'console.log(n ___ 5);',
    answers: ['%'],
    extras: ['/', '-'],
  },
  {
    topic: 'Operators',
    title: 'Average marks',
    task: 'Print the average of a and b.',
    hint: 'Add the two marks, then divide by how many there are.',
    cases: [`const a = 80;
const b = 90;`, `const a = 41;
const b = 60;`],
    starter: 'console.log((a ___ b) / ___);',
    answers: ['+', '2'],
    extras: ['*', '10'],
  },
  {
    topic: 'Comparison',
    title: 'Did they pass',
    task: 'Print true if mark is 35 or more.',
    hint: '35 must pass too. "More than or equal" is >=',
    cases: ['const mark = 35;', 'const mark = 12;', 'const mark = 90;'],
    starter: 'console.log(mark ___ 35);',
    answers: ['>='],
    extras: ['<', '==='],
  },
  {
    topic: 'Comparison',
    title: 'Text and number',
    task: 'Print true only when the number typed is 18.',
    hint: 'Which sign checks that two things are equal?',
    cases: ['const typed = "18";', 'const typed = "81";'],
    starter: 'console.log(Number(typed) ___ 18);',
    answers: ['==='],
    extras: ['>', '!=='],
  },
  {
    topic: 'Logical operators',
    title: 'Ride entry',
    task: 'Both rules must be true: age 12 or more, height 140 or more.',
    hint: 'The sign for "and" is &&',
    cases: [`const age = 13;
const height = 150;`, `const age = 10;
const height = 150;`, `const age = 14;
const height = 120;`],
    starter: 'console.log(age >= 12 ___ height >= 140);',
    answers: ['&&'],
    extras: ['||', '!'],
  },
  {
    topic: 'Logical operators',
    title: 'Weekend check',
    task: 'Print true if day is Saturday or Sunday.',
    hint: 'The sign for "or" is ||',
    cases: ['const day = "Sunday";', 'const day = "Monday";', 'const day = "Saturday";'],
    starter: 'console.log(day === "Saturday" ___ day === "Sunday");',
    answers: ['||'],
    extras: ['&&', '+'],
  },
  {
    topic: 'if else',
    title: 'Pass or fail',
    task: 'Print Pass for 35 or more, otherwise Fail.',
    hint: 'The word for "otherwise" is else.',
    cases: ['const mark = 50;', 'const mark = 20;', 'const mark = 35;'],
    starter: `if (mark >= 35) {
  console.log("___");
} ___ {
  console.log("Fail");
}`,
    answers: ['Pass', 'else'],
    extras: ['Fail', 'while'],
  },
  {
    topic: 'if else',
    title: 'Which sign',
    task: 'Print Positive, Negative or Zero.',
    hint: 'Negative numbers are less than 0.',
    cases: ['const n = -4;', 'const n = 7;', 'const n = 0;'],
    starter: `if (n > 0) {
  console.log("Positive");
} else if (n ___ 0) {
  console.log("Negative");
} else {
  console.log("___");
}`,
    answers: ['<', 'Zero'],
    extras: ['>', 'Negative'],
  },
  {
    topic: 'for loop',
    title: 'Count up',
    task: 'Print the numbers from 1 up to n.',
    hint: 'Go on while i is less than or equal to n, adding 1 each time.',
    cases: ['const n = 5;', 'const n = 3;', 'const n = 7;'],
    starter: `for (let i = 1; i ___ n; i___) {
  console.log(i);
}`,
    answers: ['<=', '++'],
    extras: ['<', '--'],
  },
  {
    topic: 'for loop',
    title: 'Add them all',
    task: 'Add the numbers from 1 to n and print the total.',
    hint: '+= adds to what is already there.',
    cases: ['const n = 5;', 'const n = 10;', 'const n = 1;'],
    starter: `let total = 0;
for (let i = 1; i <= n; i++) {
  total ___ i;
}
console.log(___);`,
    answers: ['+=', 'total'],
    extras: ['=', 'i'],
  },
  {
    topic: 'while loop',
    title: 'Countdown',
    task: 'Print the numbers from n down to 1.',
    hint: 'Counting down: stay at 1 or more, and take away 1.',
    cases: ['const n = 5;', 'const n = 3;'],
    starter: `let i = n;
while (i ___ 1) {
  console.log(i);
  i___;
}`,
    answers: ['>=', '--'],
    extras: ['<=', '++'],
  },
  {
    topic: 'while loop',
    title: 'Times table',
    task: 'Print n times 1, 2, 3, 4 and 5.',
    hint: 'Times is *, and i must go up each round.',
    cases: ['const n = 3;', 'const n = 7;'],
    starter: `let i = 1;
while (i <= 5) {
  console.log(n ___ i);
  i___;
}`,
    answers: ['*', '++'],
    extras: ['+', '--'],
  },
  {
    topic: 'Loops with if',
    title: 'Even numbers',
    task: 'Print only the even numbers from 1 to n.',
    hint: 'Use a for loop from 1 to n. Inside it, if (i % 2 === 0) print i.',
    cases: ['const n = 10;', 'const n = 6;'],
    solution: `for (let i = 1; i <= n; i++) {
  if (i % 2 === 0) {
    console.log(i);
  }
}`,
  },
  {
    topic: 'Loops with if',
    title: 'Small or big',
    task: 'Count from 1 to n. Print Small for 1, 2 and 3, and Big for the rest.',
    hint: 'Start with let i = 1. Inside while (i <= n), use if (i <= 3) and else, then i++.',
    cases: ['const n = 5;', 'const n = 7;'],
    solution: `let i = 1;
while (i <= n) {
  if (i <= 3) {
    console.log("Small");
  } else {
    console.log("Big");
  }
  i++;
}`,
  },
];
