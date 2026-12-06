export function computeTrustScore({
  verified = false,
  completedCount = 0,
  cancelledCount = 0,
  avgRating = 0,
  reviewCount = 0,
}) {
  const factors = [];
  let score = 0;

  // 1. Verification (45 pts)
  if (verified) {
    score += 45;
    factors.push('Verified ID & credentials');
  } else {
    score += 10;
  }

  // 2. Customer rating (25 pts) — neutral 15 pts for new providers without reviews
  if (reviewCount > 0 && avgRating > 0) {
    const ratingPts = Math.round((Math.min(5, avgRating) / 5) * 25);
    score += ratingPts;
    factors.push(`${Number(avgRating).toFixed(1)}★ (${reviewCount} reviews)`);
  } else {
    score += 15;
    factors.push('New provider (neutral rating)');
  }

  // 3. Completed jobs (20 pts) — neutral 10 pts when no history yet
  if (completedCount > 0) {
    const jobPts = Math.min(20, completedCount * 4);
    score += jobPts;
    factors.push(`${completedCount} completed job${completedCount === 1 ? '' : 's'}`);
  } else {
    score += 10;
  }

  // 4. Low cancellation record (10 pts)
  const totalFinished = completedCount + cancelledCount;
  const cancelRate = totalFinished > 0 ? cancelledCount / totalFinished : 0;
  const reliabilityPts = Math.max(0, Math.round(10 - cancelRate * 20));
  score += reliabilityPts;
  if (totalFinished > 0 && cancelledCount === 0) {
    factors.push('0% cancellations');
  }

  return {
    trustScore: Math.max(0, Math.min(100, score)),
    factors,
  };
}

export function rankServices(services = [], statsByProvider = new Map()) {
  if (!services.length) return [];
  const maxPrice = Math.max(...services.map((s) => Number(s.price || 0)), 1);
  const minPrice = Math.min(...services.map((s) => Number(s.price || 0)), maxPrice);
  const priceSpan = Math.max(1, maxPrice - minPrice);

  return services
    .map((service) => {
      const pid = String(service.provider?._id || service.provider);
      const stats = statsByProvider.get(pid) || {
        completedCount: 0,
        cancelledCount: 0,
        avgRating: 0,
        reviewCount: 0,
      };

      const { trustScore, factors } = computeTrustScore({
        verified: Boolean(service.providerVerified ?? true),
        ...stats,
      });

      const priceNorm =
        maxPrice === minPrice ? 100 : Math.round(((maxPrice - Number(service.price || 0)) / priceSpan) * 100);
      const matchScore = Math.round(trustScore * 0.7 + priceNorm * 0.3);

      const reasons = [...factors];
      if (priceNorm >= 70 && services.length > 1) {
        reasons.push('Competitive price');
      }

      return {
        ...service,
        trustScore,
        avgRating: stats.avgRating,
        reviewCount: stats.reviewCount,
        completedJobs: stats.completedCount,
        matchScore,
        reasons,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore);
}
