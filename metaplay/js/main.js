$(document).ready(function () {
    new Swiper('.swiper-main', {
        loop: true,
        slidesPerView: 1.35,
        centeredSlides: true,
        spaceBetween: 0,
        speed: 500,
        autoplay: {
            delay: 3000,
        },
        pagination: {
            el: '.swiper-pagination',
        },
    });

    new Swiper('.swiper-popular', {
        loop: true,
        slidesPerView: 1.2,
        centeredSlides: false,
        spaceBetween: 16,
        speed: 500,
        autoplay: {
            delay: 4000,
        },
    });

    new Swiper('.swiper-hotgame', {
        loop: true,
        slidesPerView: 2.3,
        centeredSlides: false,
        spaceBetween: 14,
        speed: 700,
        autoplay: {
            delay: 4700,
        },
    });

    new Swiper('.swiper-winner', {
        loop: true,
        slidesPerView: 1.3,
        centeredSlides: false,
        spaceBetween: 14,
        speed: 700,
        autoplay: {
            delay: 4700,
        },
    });

    new Swiper(".swiper-onboard", {
        loop: false,
        slidesPerView: 1,
        centeredSlides: false,
        spaceBetween: 32,
        speed: 700,
        delay: 4700,
        pagination: {
            el: ".swiper-pagination",
            clickable: true,
        },
    });

    if ($('body').find('.section--last').length > 0) {
        $('.content').css('padding-bottom', '0');
    }
});

$('.button-favorite').click(function () {
    $(this).toggleClass('active');

    if ($('.button-favorite').hasClass('active')) {
        alert('Game added to favorite');
    } else {
        alert('Game removed from favorite')
    }
})

$('#search').click(function () {
    $('.header-search').slideToggle();
})

// Hide the logo splash as soon as the page can be used. It used to wait for window "load"
// (every image on the page, including CMS posters) plus a 600 ms fade, which felt like a long loading screen.
$(function () { $('.loader').fadeOut(150); });
