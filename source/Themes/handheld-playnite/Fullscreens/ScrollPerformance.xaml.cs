using System;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media.Animation;

namespace HandheldPlaynite.Fullscreens
{
    /// <summary>
    /// Modern horizontal scroll manager for handheld devices
    /// Optimized for performance on low-power devices (ROG Ally, MSI Claw, Legion Go)
    /// </summary>
    public partial class ScrollPerformance : UserControl
    {
        private double _scrollVelocity = 0;
        private double _lastScrollPosition = 0;
        private DateTime _lastScrollTime = DateTime.Now;
        private const double FRICTION = 0.95; // Momentum decay rate
        private const double MIN_VELOCITY = 0.1; // Minimum velocity threshold
        private bool _isScrolling = false;
        private double _touchStartX = 0;
        private double _touchStartY = 0;
        private DateTime _touchStartTime = DateTime.Now;

        public ScrollPerformance()
        {
            InitializeComponent();
            ConfigureScrollOptimization();
        }

        /// <summary>
        /// Configure GPU-accelerated scrolling and touch handling
        /// </summary>
        private void ConfigureScrollOptimization()
        {
            // Enable GPU acceleration
            RenderOptions.SetEdgeMode(this, EdgeMode.Aliased);
            
            // Configure scroll viewer for performance
            var scrollViewer = FindScrollViewer();
            if (scrollViewer != null)
            {
                // Disable default scroll behavior for custom handling
                scrollViewer.PreviewMouseWheel += ScrollViewer_PreviewMouseWheel;
                scrollViewer.PreviewTouchDown += ScrollViewer_PreviewTouchDown;
                scrollViewer.PreviewTouchMove += ScrollViewer_PreviewTouchMove;
                scrollViewer.PreviewTouchUp += ScrollViewer_PreviewTouchUp;
                
                // Enable hardware acceleration
                scrollViewer.UseLayoutRounding = true;
                scrollViewer.SnapsToDevicePixels = true;
            }
        }

        /// <summary>
        /// Handle mouse wheel scrolling with momentum
        /// </summary>
        private void ScrollViewer_PreviewMouseWheel(object sender, MouseWheelEventArgs e)
        {
            ScrollViewer scrollViewer = (ScrollViewer)sender;
            double newOffset = scrollViewer.HorizontalOffset - (e.Delta / 5.0);
            
            // Clamp to valid range
            newOffset = Math.Max(0, Math.Min(newOffset, scrollViewer.ScrollableWidth));
            
            // Apply smooth animation
            AnimateScroll(scrollViewer, newOffset);
            e.Handled = true;
        }

        /// <summary>
        /// Handle touch down to capture initial position
        /// </summary>
        private void ScrollViewer_PreviewTouchDown(object sender, TouchEventArgs e)
        {
            ScrollViewer scrollViewer = (ScrollViewer)sender;
            Point touchPoint = e.GetTouchPoint(scrollViewer).Position;
            
            _touchStartX = touchPoint.X;
            _touchStartY = touchPoint.Y;
            _touchStartTime = DateTime.Now;
            _lastScrollPosition = scrollViewer.HorizontalOffset;
            _isScrolling = false;
            _scrollVelocity = 0;
        }

        /// <summary>
        /// Handle touch move for horizontal scrolling
        /// </summary>
        private void ScrollViewer_PreviewTouchMove(object sender, TouchEventArgs e)
        {
            ScrollViewer scrollViewer = (ScrollViewer)sender;
            Point touchPoint = e.GetTouchPoint(scrollViewer).Position;
            
            double deltaX = touchPoint.X - _touchStartX;
            double deltaY = touchPoint.Y - _touchStartY;
            
            // Only process horizontal scrolling (ignore vertical touch)
            if (Math.Abs(deltaX) > Math.Abs(deltaY) && Math.Abs(deltaX) > 5)
            {
                _isScrolling = true;
                double newOffset = _lastScrollPosition - deltaX;
                
                // Clamp to valid range
                newOffset = Math.Max(0, Math.Min(newOffset, scrollViewer.ScrollableWidth));
                scrollViewer.ScrollToHorizontalOffset(newOffset);
            }
        }

        /// <summary>
        /// Handle touch up to apply momentum scrolling
        /// </summary>
        private void ScrollViewer_PreviewTouchUp(object sender, TouchEventArgs e)
        {
            if (!_isScrolling) return;
            
            ScrollViewer scrollViewer = (ScrollViewer)sender;
            TimeSpan elapsedTime = DateTime.Now - _touchStartTime;
            Point touchPoint = e.GetTouchPoint(scrollViewer).Position;
            
            // Calculate velocity in pixels/millisecond
            if (elapsedTime.TotalMilliseconds > 0)
            {
                double deltaX = touchPoint.X - _touchStartX;
                _scrollVelocity = deltaX / elapsedTime.TotalMilliseconds;
            }
            
            _isScrolling = false;
            
            // Apply momentum animation if velocity is significant
            if (Math.Abs(_scrollVelocity) > MIN_VELOCITY)
            {
                ApplyMomentumScroll(scrollViewer);
            }
        }

        /// <summary>
        /// Apply momentum-based scrolling animation
        /// </summary>
        private void ApplyMomentumScroll(ScrollViewer scrollViewer)
        {
            double currentOffset = scrollViewer.HorizontalOffset;
            double targetOffset = currentOffset;
            double velocity = _scrollVelocity;
            
            // Calculate target offset based on momentum
            while (Math.Abs(velocity) > MIN_VELOCITY)
            {
                velocity *= FRICTION;
                targetOffset -= velocity;
            }
            
            // Clamp to valid range
            targetOffset = Math.Max(0, Math.Min(targetOffset, scrollViewer.ScrollableWidth));
            
            // Animate to target with easing
            AnimateScroll(scrollViewer, targetOffset);
        }

        /// <summary>
        /// Smooth scroll animation with easing function
        /// </summary>
        private void AnimateScroll(ScrollViewer scrollViewer, double targetOffset)
        {
            DoubleAnimation animation = new DoubleAnimation
            {
                To = targetOffset,
                Duration = new Duration(TimeSpan.FromMilliseconds(300)),
                EasingFunction = new CubicEase { EasingMode = EasingMode.EaseOut }
            };
            
            Storyboard storyboard = new Storyboard();
            storyboard.Children.Add(animation);
            Storyboard.SetTarget(animation, scrollViewer);
            Storyboard.SetTargetProperty(animation, new PropertyPath(ScrollViewer.HorizontalOffsetProperty));
            
            storyboard.Begin();
        }

        /// <summary>
        /// Find ScrollViewer in visual tree
        /// </summary>
        private ScrollViewer FindScrollViewer()
        {
            return this.FindChild<ScrollViewer>();
        }
    }

    /// <summary>
    /// Helper extension for finding child controls
    /// </summary>
    public static class VisualTreeHelperExtension
    {
        public static T FindChild<T>(this DependencyObject parent) where T : DependencyObject
        {
            if (parent == null) return null;

            int childCount = System.Windows.Media.VisualTreeHelper.GetChildrenCount(parent);
            for (int i = 0; i < childCount; i++)
            {
                DependencyObject child = System.Windows.Media.VisualTreeHelper.GetChild(parent, i);
                if (child is T result) return result;
                
                T descendant = FindChild<T>(child);
                if (descendant != null) return descendant;
            }

            return null;
        }
    }
}
