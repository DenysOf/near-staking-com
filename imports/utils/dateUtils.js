import moment from "moment";


function toHTML5FMTDate(date){
  return moment(date).format(moment.HTML5_FMT.DATE);
}

function last7days() {
  const date = new Date();
  return toHTML5FMTDate(date.setDate(date.getDate() - 7));
}

function last14days() {
  const date = new Date();
  return toHTML5FMTDate( date.setDate(date.getDate() - 14));
}

function last30days() {
  const date = new Date();
  return  toHTML5FMTDate(date.setDate(date.getDate() - 30));
}
function last3months() {
  const date = new Date();
  return toHTML5FMTDate(date.setMonth(date.getMonth() - 3));
}
function last12months() {
  const date = new Date();
  return toHTML5FMTDate(date.setMonth(date.getMonth() - 12));
}
function monthsToDate() {
  const date = new Date();
  return toHTML5FMTDate(new Date(date.getFullYear(), date.getMonth(), 1));
}

function quarterToDate() {
  const date = new Date();
  const m = date.getMonth() - date.getMonth() % 3;
  const quarter =  moment(new Date(date.getFullYear(), m, 1)).format('MM-DD-YYYY');
  return toHTML5FMTDate(new Date(quarter));
}

function bigintToDate(timestamp) {
  const timeInSeconds = Math.floor(timestamp / 1000000);
  return new Date(timeInSeconds);
}

export const dateUtils = {
  last7days,
  last14days,
  last30days,
  last3months,
  last12months,
  monthsToDate,
  quarterToDate,
  toHTML5FMTDate,
  bigintToDate,
};
