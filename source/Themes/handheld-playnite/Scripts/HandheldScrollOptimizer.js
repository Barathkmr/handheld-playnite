/**
 * Handheld Scroll Optimizer
 * Optimizes horizontal scrolling for low-power handheld devices
 * Designed for ROG Ally, MSI Claw, Legion Go, and similar devices
 */

class HandheldScrollOptimizer {
  constructor(containerSelector = '.scroll-container') {
    this.container = document.querySelector(containerSelector);
    this.scrollVelocity = 0;
    this.lastScrollPosition = 0;
    this.lastScrollTime = Date.now();
    this.animationFrameId = null;
    this.isScrolling = false;
    this.touchStartX = 0;
    this.touchStartTime = 0;
    
    // Performance constants
    this.FRICTION = 0.95;
    this.MIN_VELOCITY = 0.1;
    this.ANIMATION_FRAME_RATE = 60;
    
    this.init();
  }

  /**
   * Initialize scroll optimization
   */
  init() {
    if (!this.container) return;
    
    // Use passive event listeners for better performance
    this.container.addEventListener('touchstart', this.onTouchStart.bind(this), { passive: true });
    this.container.addEventListener('touchmove', this.onTouchMove.bind(this), { passive: false });
    this.container.addEventListener('touchend', this.onTouchEnd.bind(this), { passive: true });
    
    // Keyboard scroll support
    this.container.addEventListener('keydown', this.onKeyDown.bind(this));
    
    // Mouse wheel support (desktop mode)
    this.container.addEventListener('wheel', this.onWheel.bind(this), { passive: false });
    
    // Enable CSS optimization
    this.optimizeCSS();
  }

  /**
   * Apply CSS optimizations for better performance
   */
  optimizeCSS() {
    this.container.style.willChange = 'scroll-position';
    this.container.style.contain = 'layout style paint';
    this.container.style.overscrollBehaviorX = 'none'; // Prevent rubber band effect on handheld
    this.container.style.scrollBehavior = 'auto'; // Use auto for touch, not smooth
  }

  /**
   * Handle touch start
   */
  onTouchStart(e) {
    if (e.touches.length !== 1) return; // Only single touch
    
    this.touchStartX = e.touches[0].clientX;
    this.touchStartTime = Date.now();
    this.lastScrollPosition = this.container.scrollLeft;
    this.isScrolling = false;
    this.scrollVelocity = 0;
    
    // Cancel any ongoing momentum animation
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
  }

  /**
   * Handle touch move for horizontal scrolling
   */
  onTouchMove(e) {
    if (e.touches.length !== 1 || this.isScrolling) return;
    
    const currentX = e.touches[0].clientX;
    const deltaX = currentX - this.touchStartX;
    
    // Detect horizontal scroll (ignore vertical swipes)
    if (Math.abs(deltaX) > 5) {
      this.isScrolling = true;
      const newPosition = this.lastScrollPosition - deltaX;
      
      // Use requestAnimationFrame for smooth 60fps scrolling
      requestAnimationFrame(() => {
        this.container.scrollLeft = Math.max(
          0,
          Math.min(newPosition, this.container.scrollWidth - this.container.clientWidth)
        );
      });
    }
  }

  /**
   * Handle touch end with momentum scrolling
   */
  onTouchEnd(e) {
    if (!this.isScrolling) return;
    
    const elapsedTime = Date.now() - this.touchStartTime;
    const lastTouchX = e.changedTouches[0].clientX;
    const deltaX = lastTouchX - this.touchStartX;
    
    // Calculate velocity in pixels per millisecond
    if (elapsedTime > 0) {
      this.scrollVelocity = deltaX / elapsedTime;
    }
    
    this.isScrolling = false;
    
    // Apply momentum if velocity is significant
    if (Math.abs(this.scrollVelocity) > this.MIN_VELOCITY) {
      this.applyMomentumScroll();
    }
  }

  /**
   * Apply momentum-based scrolling animation
   */
  applyMomentumScroll() {
    const startPosition = this.container.scrollLeft;
    const startTime = Date.now();
    let velocity = this.scrollVelocity;
    
    const animate = () => {
      velocity *= this.FRICTION;
      
      if (Math.abs(velocity) > this.MIN_VELOCITY) {
        const newPosition = startPosition - velocity * (Date.now() - startTime);
        const maxScroll = this.container.scrollWidth - this.container.clientWidth;
        
        this.container.scrollLeft = Math.max(0, Math.min(newPosition, maxScroll));
        this.animationFrameId = requestAnimationFrame(animate);
      } else {
        cancelAnimationFrame(this.animationFrameId);
      }
    };
    
    this.animationFrameId = requestAnimationFrame(animate);
  }

  /**
   * Handle mouse wheel scrolling (desktop mode)
   */
  onWheel(e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) return; // Only horizontal scroll
    
    e.preventDefault();
    
    const scrollAmount = e.deltaX || e.deltaY;
    const newPosition = this.container.scrollLeft + scrollAmount;
    
    this.smoothScroll(newPosition);
  }

  /**
   * Handle keyboard navigation
   */
  onKeyDown(e) {
    let newPosition = this.container.scrollLeft;
    const scrollAmount = 50; // Pixels per key press
    
    switch (e.key) {
      case 'ArrowLeft':
        newPosition -= scrollAmount;
        e.preventDefault();
        break;
      case 'ArrowRight':
        newPosition += scrollAmount;
        e.preventDefault();
        break;
      case 'Home':
        newPosition = 0;
        e.preventDefault();
        break;
      case 'End':
        newPosition = this.container.scrollWidth - this.container.clientWidth;
        e.preventDefault();
        break;
      default:
        return;
    }
    
    this.smoothScroll(newPosition);
  }

  /**
   * Smooth scroll with easing function (cubic-out)
   */
  smoothScroll(targetPosition) {
    const startPosition = this.container.scrollLeft;
    const startTime = Date.now();
    const duration = 300; // milliseconds
    const distance = targetPosition - startPosition;
    
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
    
    const animate = () => {
      const elapsedTime = Date.now() - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      const easeProgress = easeOutCubic(progress);
      
      const maxScroll = this.container.scrollWidth - this.container.clientWidth;
      const newPosition = Math.max(
        0,
        Math.min(startPosition + distance * easeProgress, maxScroll)
      );
      
      this.container.scrollLeft = newPosition;
      
      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };
    
    requestAnimationFrame(animate);
  }

  /**
   * Enable scroll snap for snap-to-grid navigation
   */
  enableScrollSnap(snapPoints = null) {
    if (snapPoints) {
      this.container.style.scrollSnapType = 'x mandatory';
      this.container.style.scrollPaddingLeft = '0';
    }
  }

  /**
   * Cleanup resources
   */
  destroy() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
    }
    this.container.removeEventListener('touchstart', this.onTouchStart.bind(this));
    this.container.removeEventListener('touchmove', this.onTouchMove.bind(this));
    this.container.removeEventListener('touchend', this.onTouchEnd.bind(this));
    this.container.removeEventListener('keydown', this.onKeyDown.bind(this));
    this.container.removeEventListener('wheel', this.onWheel.bind(this));
  }
}

// Export for use in modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = HandheldScrollOptimizer;
}
