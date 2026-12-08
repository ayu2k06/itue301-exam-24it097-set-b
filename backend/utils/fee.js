// Scenario rule: fee = doctor's consultationFee, or 80% of it for a video visit
// (rounded to the nearest rupee). Example: Rs 500 doctor, video visit = Rs 400.
function calculateFee(consultationFee, visitType) {
  if (visitType === 'video') {
    return Math.round(consultationFee * 0.8);
  }
  return consultationFee;
}

module.exports = { calculateFee };
