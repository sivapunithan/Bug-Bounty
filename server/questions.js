// Edit this list to change the questions. Restart the server afterwards.
// They are asked in this order, which follows the class. Loops are last.
// The first option is the correct one; the server shuffles them. "answer" explains why,
// and stays on the server until the round ends.
export default [
  {
    topic: 'Variables',
    title: 'Total marks',
    code: `const maths = "40";
const science = 35;
console.log(maths + science); // we want 75`,
    options: ['Number(maths) + science', 'String(science) + maths', 'science + maths', 'Use let instead of const'],
    answer: '"40" is a string, so + joins them into "4035". Use Number(maths).',
  },
  {
    topic: 'Variables',
    title: 'Capital matters',
    code: `let studentName = "Anu";
console.log(studentname);`,
    options: ['Write studentName in console.log', 'Write "studentname" in quotes', 'Change let to const', 'Write studentname()'],
    answer: 'Names are case-sensitive. Write studentName, with a capital N.',
  },
  {
    topic: 'Variables',
    title: 'Too early',
    code: `console.log(city);
let city = "Nagercoil";`,
    options: ['Move the let line to the top', 'Change let to const', 'Print "city" in quotes', 'Add another ; after city'],
    answer: 'city is used before it is declared. Move the let line above.',
  },
  {
    topic: 'Variables',
    title: 'Said it twice',
    code: `let age = 19; // should become 20
let age = 20;
console.log(age);`,
    options: ['Remove let from the second line', 'Change both lets to const', 'Write let Age = 20', 'Delete the console.log line'],
    answer: 'let cannot declare the same name twice. Write age = 20.',
  },
  {
    topic: 'Variables',
    title: 'Inside the box',
    code: `if (true) {
  let secret = 42;
}
console.log(secret); // we want 42`,
    options: ['Declare secret outside the block', 'Change let to const', 'Print "secret" in quotes', 'Use if (false)'],
    answer: 'secret only exists inside the { } block. Declare it outside.',
  },
  {
    topic: 'const',
    title: 'The constant counter',
    code: `const score = 10;
score = score + 5;
console.log(score);`,
    options: ['Use let instead of const', 'Use == instead of =', 'Write const before score again', 'Remove the console.log'],
    answer: 'A const cannot be reassigned. Use let.',
  },
  {
    topic: 'const',
    title: 'Empty promise',
    code: `const total;
total = 100;
console.log(total);`,
    options: ['const total = 100;', 'total == 100;', 'const total = ;', 'const total; const total = 100;'],
    answer: 'A const needs its value when declared: const total = 100;',
  },
  {
    topic: 'Operators',
    title: 'Average marks',
    code: `const a = 80;
const b = 90;
console.log(a + b / 2); // we want 85`,
    options: ['(a + b) / 2', 'a / 2 + b', 'a + (b / 2)', 'a + b % 2'],
    answer: 'Division happens first. Write (a + b) / 2.',
  },
  {
    topic: 'Operators',
    title: 'Even or odd',
    code: `const n = 8;
if (n / 2 === 0) {
  console.log("Even");
} else {
  console.log("Odd");
}`,
    options: ['n % 2 === 0', 'n / 2 === 1', 'n % 2 === 1', 'n * 2 === 0'],
    answer: '/ divides. Use the remainder: n % 2 === 0.',
  },
  {
    topic: 'Operators',
    title: 'Add one more',
    code: `let count = 5;
count =+ 1;
console.log(count); // we want 6`,
    options: ['count += 1;', 'count = 1;', 'count =- 1;', 'count == 1;'],
    answer: '=+ stores +1 in count. Write count += 1.',
  },
  {
    topic: 'Operators',
    title: 'Before or after',
    code: `let x = 5;
const y = x++;
console.log(y); // we want 6`,
    options: ['const y = ++x;', 'const y = x--;', 'const y = x;', 'const y = x + x;'],
    answer: 'x++ gives the old value first. Use ++x.',
  },
  {
    topic: 'Operators',
    title: 'Square it',
    code: `const side = 5;
console.log(side ^ 2); // we want 25`,
    options: ['side ** 2', 'side * 2', 'side % 2', 'side + side'],
    answer: '^ is not "power" in JavaScript. Use side ** 2.',
  },
  {
    topic: 'Comparison',
    title: 'Text and number',
    code: `const typed = "18"; // from an input box
if (typed === 18) {
  console.log("You can vote");
}`,
    options: ['Number(typed) === 18', 'typed = 18', 'typed === "Number"', 'typed > 18'],
    answer: 'A string is never === a number. Compare Number(typed) === 18.',
  },
  {
    topic: 'Comparison',
    title: 'Pass or fail',
    code: `const mark = 35; // pass mark is 35
if (mark > 35) {
  console.log("Pass");
} else {
  console.log("Fail");
}`,
    options: ['mark >= 35', 'mark < 35', 'mark > 36', 'mark !== 35'],
    answer: 'A mark of 35 prints Fail. Use >=.',
  },
  {
    topic: 'Comparison',
    title: 'Blank is not zero',
    code: `const typed = ""; // the box was left empty
if (typed == 0) {
  console.log("You scored zero"); // should not print
}`,
    options: ['typed === 0', 'typed = 0', 'typed >= 0', 'typed != 1'],
    answer: '== converts "" to 0. Use ===, which also checks the type.',
  },
  {
    topic: 'Logical operators',
    title: 'Weekend check',
    code: `const day = "Monday";
if (day === "Saturday" || "Sunday") {
  console.log("Holiday!");
}`,
    options: ['day === "Saturday" || day === "Sunday"', 'day === "Saturday" && day === "Sunday"', 'day = "Saturday" || "Sunday"', 'day === ("Saturday" || "Sunday")'],
    answer: '"Sunday" alone is always true. Write day === "Sunday" after ||.',
  },
  {
    topic: 'Logical operators',
    title: 'Ride entry',
    code: `const age = 10;
const height = 150;
// need age 12+ AND height 140+
if (age >= 12 || height >= 140) {
  console.log("Enjoy the ride");
}`,
    options: ['Use && instead of ||', 'Use age <= 12', 'Swap the two conditions', 'Add an else block'],
    answer: '|| needs only one to be true. Use &&.',
  },
  {
    topic: 'Logical operators',
    title: 'Between the numbers',
    code: `const mark = 150;
if (0 <= mark <= 100) {
  console.log("Valid mark");
}`,
    options: ['mark >= 0 && mark <= 100', 'mark >= 0 || mark <= 100', '0 < mark < 100', 'mark === 0 - 100'],
    answer: 'Compare twice: mark >= 0 && mark <= 100.',
  },
  {
    topic: 'Logical operators',
    title: 'Locked out',
    code: `const isRaining = false;
// play only when it is NOT raining
if (isRaining) {
  console.log("Play cricket");
}`,
    options: ['if (!isRaining)', 'if (isRaining === true)', 'if (isRaining = false)', 'if ("isRaining" === false)'],
    answer: 'Add ! to flip it: if (!isRaining).',
  },
  {
    topic: 'if else',
    title: 'Always the winner',
    code: `let lives = 0;
if (lives = 3) {
  console.log("You are still playing");
}`,
    options: ['lives === 3', 'lives => 3', 'lives =+ 3', '!lives = 3'],
    answer: '= assigns a value. Compare with ===.',
  },
  {
    topic: 'if else',
    title: 'Grade machine',
    code: `const mark = 95; // should be Outstanding
if (mark >= 35) {
  console.log("Pass");
} else if (mark >= 90) {
  console.log("Outstanding");
}`,
    options: ['Check mark >= 90 first', 'Remove the word else', 'Change 35 to 95', 'Use mark === 90'],
    answer: 'The first true branch wins. Check mark >= 90 first.',
  },
  {
    topic: 'if else',
    title: 'The sneaky semicolon',
    code: `const balance = 0;
if (balance > 100); {
  console.log("Buy the ticket");
}`,
    options: ['Remove the ; after the )', 'Use balance < 100', 'Add a ; after the }', 'Use balance = 100'],
    answer: 'The ; ends the if, so the block always runs. Remove it.',
  },
  {
    topic: 'if else',
    title: 'Else with a condition',
    code: `const n = -4;
if (n > 0) {
  console.log("Positive");
} else (n < 0) {
  console.log("Negative");
}`,
    options: ['else if (n < 0) {', 'elseif (n < 0) {', 'else: (n < 0) {', 'if else (n < 0) {'],
    answer: 'else takes no condition. Write else if (n < 0).',
  },
  {
    topic: 'for loop',
    title: 'Count to five',
    code: `for (let i = 1; i < 5; i++) {
  console.log(i); // we want 1 to 5
}`,
    options: ['i <= 5', 'i > 5', 'i == 5', 'Start with i = 0'],
    answer: 'It stops at 4. Use i <= 5.',
  },
  {
    topic: 'for loop',
    title: 'Countdown',
    code: `for (let i = 5; i >= 1; i++) {
  console.log(i); // we want 5 down to 1
}`,
    options: ['Change i++ to i--', 'Change i >= 1 to i > 1', 'Change i >= 1 to i <= 1', 'Start with i = 1'],
    answer: 'i++ moves away from 1, so it never stops. Use i--.',
  },
  {
    topic: 'for loop',
    title: 'Add them all',
    code: `let total = 0;
for (let i = 1; i <= 5; i++) {
  total = i;
}
console.log(total); // we want 15`,
    options: ['total += i;', 'total =+ i;', 'total = total + 1;', 'total = i + i;'],
    answer: 'total = i replaces the value each time. Use total += i.',
  },
  {
    topic: 'for loop',
    title: 'Say it thrice',
    code: `for (let i = 1; i <= 3; i++); {
  console.log("Hello"); // we want 3 times
}`,
    options: ['Remove the ; after the )', 'Change i <= 3 to i < 3', 'Add a ; after the }', 'Start with i = 0'],
    answer: 'The ; ends the loop, so the block runs only once. Remove it.',
  },
  {
    topic: 'while loop',
    title: 'Never stops',
    code: `let i = 1;
while (i <= 3) {
  console.log(i); // we want 1, 2, 3
}`,
    options: ['Add i++ inside the loop', 'Add i++ after the loop', 'Change i <= 3 to i >= 1', 'Change while to if'],
    answer: 'i never changes. Add i++ inside the loop.',
  },
  {
    topic: 'while loop',
    title: 'Not even once',
    code: `let count = 0;
while (count > 5) {
  console.log(count); // we want 0 to 4
  count++;
}`,
    options: ['count < 5', 'count >= 5', 'count <= 5', 'count === 5'],
    answer: '0 > 5 is false, so the loop never starts. Use count < 5.',
  },
  {
    topic: 'while loop',
    title: 'Odd numbers',
    code: `let i = 1;
while (i < 10) {
  console.log(i); // we want 1, 3, 5, 7, 9
  i + 2;
}`,
    options: ['i += 2;', 'i =+ 2;', 'i++;', 'i * 2;'],
    answer: 'i + 2 is never stored. Use i += 2.',
  },
  {
    topic: 'while loop',
    title: 'Fill the glass',
    code: `let water = 0;
while (water <= 5) {
  water++;
}
console.log(water); // we want 5`,
    options: ['water < 5', 'water >= 5', 'water === 5', 'water != 6'],
    answer: '<= lets it run one extra time. Use water < 5.',
  },
];
