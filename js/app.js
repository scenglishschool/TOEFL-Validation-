// Datos ficticios para revisar el diseño. Después conectaremos esta vista
// a una base de datos y al panel administrativo.
const student = {
  number: "DEMO-001",
  name: "Nombre de ejemplo",
  dob: "January 01, 2000",
  sex: "—",
  timesTaken: "1",
  nativeCountry: "MEX",
  nativeLanguage: "Spanish",
  listening: "61",
  structure: "59",
  reading: "50",
  total: "550",
  cefr: "B2",
  evaluationDate: "September 07, 2026"
};

const fields = [
  ["Student Number", student.number],
  ["Name", student.name],
  ["DOB", student.dob],
  ["Sex", student.sex],
  ["Times Taken TOEFL", student.timesTaken],
  ["Native Country", student.nativeCountry],
  ["Native Language", student.nativeLanguage]
];

document.querySelector("#student-data").innerHTML = fields
  .map(([label, value]) => `<div class="data-row"><dt>${label}</dt><dd>${value}</dd></div>`)
  .join("");

document.querySelector("#listening").textContent = student.listening;
document.querySelector("#structure").textContent = student.structure;
document.querySelector("#reading").textContent = student.reading;
document.querySelector("#total").textContent = student.total;
document.querySelector("#cefr").textContent = student.cefr;
document.querySelector("#evaluation-date").textContent = student.evaluationDate;
