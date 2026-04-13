import { Mark } from '../types';

export const calculateTotalMark = (mark: Mark) => {
  if (!mark.assessments) return 0;
  return mark.assessments.reduce((acc, curr) => {
    const componentScore = (curr.score / curr.total) * curr.weightage;
    return acc + componentScore;
  }, 0);
};

export const calculateTotalClassAvg = (mark: Mark) => {
  if (!mark.assessments) return 0;
  return mark.assessments.reduce((acc, curr) => {
    const componentAvg = (curr.classAvg / curr.total) * curr.weightage;
    return acc + componentAvg;
  }, 0);
};
