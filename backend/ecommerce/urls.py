"""ecommerce URL Configuration"""

from django.contrib import admin
from django.urls import path, include, re_path
from django.conf import settings
from django.conf.urls.static import static
from django.views.static import serve
from pathlib import Path

FRONTEND_DIR = Path(settings.BASE_DIR).parent / 'frontend'


def serve_frontend(filename):
    """Return a view that serves a specific frontend HTML file."""
    from django.http import FileResponse, Http404
    def view(request, *args, **kwargs):
        filepath = FRONTEND_DIR / filename
        if not filepath.exists():
            raise Http404
        return FileResponse(open(filepath, 'rb'), content_type='text/html')
    return view


urlpatterns = [
    # Admin
    path('admin/', admin.site.urls),

    # API
    path('api/', include('store.urls')),

    # Frontend pages — serve HTML files directly
    path('', serve_frontend('index.html'), name='home'),
    path('product.html', serve_frontend('product.html'), name='product'),
    path('cart.html', serve_frontend('cart.html'), name='cart'),
    path('checkout.html', serve_frontend('checkout.html'), name='checkout'),
    path('order-success.html', serve_frontend('order-success.html'), name='order-success'),

    # Frontend static assets — css, js, images served at root paths
    re_path(r'^css/(?P<path>.*)$', serve, {'document_root': FRONTEND_DIR / 'css'}),
    re_path(r'^js/(?P<path>.*)$', serve, {'document_root': FRONTEND_DIR / 'js'}),
    re_path(r'^images/(?P<path>.*)$', serve, {'document_root': FRONTEND_DIR / 'images'}),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
