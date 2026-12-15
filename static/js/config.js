/* Edit only this file to add figures, the animation, resource URLs, and BibTeX.
 * Empty strings intentionally keep their visible placeholders.
 * Paths are relative to index.html; PNG, JPG, SVG, WebP and GIF images work.
 */
window.VOLUMEPROBE_CONFIG = {
  links: {
    paper: "https://arxiv.org/pdf/2610.13915",
    arxiv: "https://arxiv.org/abs/2610.13915",
    code: "https://github.com/JK-Liu7/VolumeProbe"
  },
  // Keep this badge ID stable if the public site moves.
  visitors: {
    publicURL: "https://volumeprobe.github.io/",
    pageId: "volumeprobe.github.io.project-page"
  },
  images: {
    teaser: "static/images/Teaser.png",                // Figure 1: static/images/teaser.png
    motivation: "static/images/Motivation_analysis.png",            // Figure 2: static/images/motivation.png
    framework: "static/images/Framework.png",             // Figure 3: static/images/framework.png
    analysisAnatomy: "static/images/Anatomy_center_distribution.png", // Figure 4
    analysisCases: "static/images/Representative Volumes_appendix.png",         // Figure 5: static/images/analysis-cases.png
    analysisInformation: "static/images/Observation_efficiency.png", // Figure 6
    analysisDiversity: "static/images/Diversity_static.png", // Figure 7
    analysisLearning: "static/images/Learning_relevance.png", // Figure 8
    analysisAssociation: "static/images/volumeprobe_cross_strategy_heatmap.png" // Figure 9
  },
  videos: {
    method: "static/videos/volumeprobe-how-it-works.mp4?v=20261013-sampling-labels",
    methodPoster: "static/images/method-poster.jpg?v=20261013-sampling-labels"
  },
  bibtex: `@inproceedings{
liu2026where,
title={Where to Look Matters: Rethinking Sub-Volume Sampling in 3D Medical Self-supervised Learning},
author={Junkai Liu and Le Zhang},
booktitle={The Fortieth Annual Conference on Neural Information Processing Systems},
year={2026},
}`
};
