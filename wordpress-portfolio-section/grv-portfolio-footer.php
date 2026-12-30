<?php
/**
 * Plugin Name: GRV Portfolio Slider & Water Footer
 * Description: Reusable [grv_portfolio] slider with rising hover preview cards and [grv_water_footer] animated HTML5 canvas footer. Vanilla HTML/CSS/JS (no jQuery).
 * Version: 1.0.0
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

/**
 * Enqueue scoped CSS and Vanilla JS only when shortcodes are used (or globally if preferred).
 */
function grv_portfolio_register_assets() {
    $base_url = plugin_dir_url( __FILE__ );

    wp_register_style(
        'grv-portfolio-style',
        $base_url . 'assets/css/grv-portfolio.css',
        array(),
        '1.0.0'
    );

    wp_register_script(
        'grv-portfolio-script',
        $base_url . 'assets/js/grv-portfolio.js',
        array(), // Zero dependencies (no jQuery)
        '1.0.0',
        true     // Load in footer
    );
}
add_action( 'wp_enqueue_scripts', 'grv_portfolio_register_assets' );

/**
 * Shortcode: [grv_portfolio title="Our Projects" subtitle="Selected shipped platforms..."]
 */
function grv_portfolio_shortcode( $atts ) {
    wp_enqueue_style( 'grv-portfolio-style' );
    wp_enqueue_script( 'grv-portfolio-script' );

    $atts = shortcode_atts(
        array(
            'eyebrow'  => 'PORTFOLIO',
            'title'    => 'Our Projects',
            'subtitle' => 'Engineered digital platforms crafted with precision, speed, and modern architecture.',
        ),
        $atts,
        'grv_portfolio'
    );

    ob_start();
    ?>
    <section class="grv-portfolio-section" aria-label="<?php echo esc_attr( $atts['title'] ); ?>">
        <div class="grv-container">
            <div class="grv-header-row">
                <div class="grv-heading-group">
                    <span class="grv-eyebrow"><?php echo esc_html( $atts['eyebrow'] ); ?></span>
                    <h2 class="grv-title"><?php echo esc_html( $atts['title'] ); ?></h2>
                    <p class="grv-subtitle"><?php echo esc_html( $atts['subtitle'] ); ?></p>
                </div>

                <div class="grv-controls" aria-label="Slider controls">
                    <button type="button" class="grv-nav-btn grv-prev-btn" aria-label="Previous project">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                    <button type="button" class="grv-nav-btn grv-next-btn" aria-label="Next project">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                    </button>
                </div>
            </div>

            <!-- Slider Viewport: extra top padding prevents clipping of rising hover preview images -->
            <div class="grv-slider-viewport" tabindex="0" role="region" aria-roledescription="carousel" aria-label="Projects carousel">
                <div class="grv-slider-track" id="grv-slider-track">
                    <!-- Project cards are injected by assets/js/grv-portfolio.js -->
                </div>
            </div>

            <div class="grv-dots" id="grv-slider-dots" role="tablist" aria-label="Slide pagination"></div>
        </div>
    </section>
    <?php
    return ob_get_clean();
}
add_shortcode( 'grv_portfolio', 'grv_portfolio_shortcode' );

/**
 * Shortcode: [grv_water_footer brand="GRV Group" tagline="Building high-impact digital experiences."]
 */
function grv_water_footer_shortcode( $atts ) {
    wp_enqueue_style( 'grv-portfolio-style' );
    wp_enqueue_script( 'grv-portfolio-script' );

    $atts = shortcode_atts(
        array(
            'brand'   => 'GRV Group India',
            'tagline' => 'Digital Solutions · Web Engineering · Brand Systems',
            'email'   => 'hello@grvgroupindia.com',
            'phone'   => '+91 9639563696',
        ),
        $atts,
        'grv_water_footer'
    );

    ob_start();
    ?>
    <footer class="grv-water-footer" id="grv-water-footer">
        <canvas class="grv-water-canvas" id="grv-water-canvas" aria-hidden="true"></canvas>

        <div class="grv-footer-inner">
            <div class="grv-footer-brand">
                <a href="#top" class="grv-footer-logo"><?php echo esc_html( $atts['brand'] ); ?></a>
                <p class="grv-footer-tagline"><?php echo esc_html( $atts['tagline'] ); ?></p>
            </div>

            <nav class="grv-footer-links" aria-label="Footer navigation">
                <a href="#projects">Projects</a>
                <a href="#services">Services</a>
                <a href="mailto:<?php echo esc_attr( $atts['email'] ); ?>"><?php echo esc_html( $atts['email'] ); ?></a>
                <a href="tel:<?php echo esc_attr( preg_replace( '/\s+/', '', $atts['phone'] ) ); ?>"><?php echo esc_html( $atts['phone'] ); ?></a>
            </nav>

            <div class="grv-footer-bottom">
                <span>&copy; <?php echo esc_html( date( 'Y' ) ); ?> <?php echo esc_html( $atts['brand'] ); ?>. All rights reserved.</span>
                <a href="#top" class="grv-back-top">Back to top &uarr;</a>
            </div>
        </div>
    </footer>
    <?php
    return ob_get_clean();
}
add_shortcode( 'grv_water_footer', 'grv_water_footer_shortcode' );
