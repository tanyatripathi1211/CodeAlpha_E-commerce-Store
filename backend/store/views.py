from rest_framework import generics, filters
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status
from django.shortcuts import get_object_or_404

from .models import Category, Product, Order
from .serializers import (
    CategorySerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    OrderCreateSerializer,
    OrderDetailSerializer,
)


class CategoryListView(generics.ListAPIView):
    """GET /api/categories/ — all categories with product counts"""
    queryset = Category.objects.all()
    serializer_class = CategorySerializer


class ProductListView(generics.ListAPIView):
    """
    GET /api/products/ — all products
    Query params:
      ?category=<slug>
      ?search=<term>
      ?featured=true
      ?min_price=<n>&max_price=<n>
    """
    serializer_class = ProductListSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['name', 'description', 'category__name']
    ordering_fields = ['price', 'rating', 'created_at', 'name']
    ordering = ['-created_at']

    def get_queryset(self):
        qs = Product.objects.select_related('category').all()

        category_slug = self.request.query_params.get('category')
        if category_slug and category_slug != 'all':
            qs = qs.filter(category__slug=category_slug)

        featured = self.request.query_params.get('featured')
        if featured == 'true':
            qs = qs.filter(featured=True)

        min_price = self.request.query_params.get('min_price')
        max_price = self.request.query_params.get('max_price')
        if min_price:
            qs = qs.filter(price__gte=min_price)
        if max_price:
            qs = qs.filter(price__lte=max_price)

        return qs


class ProductDetailView(generics.RetrieveAPIView):
    """GET /api/products/<slug>/"""
    queryset = Product.objects.select_related('category').all()
    serializer_class = ProductDetailSerializer
    lookup_field = 'slug'


class RelatedProductsView(generics.ListAPIView):
    """GET /api/products/<slug>/related/ — same category, exclude self"""
    serializer_class = ProductListSerializer

    def get_queryset(self):
        slug = self.kwargs['slug']
        product = get_object_or_404(Product, slug=slug)
        return (
            Product.objects
            .filter(category=product.category)
            .exclude(slug=slug)
            .order_by('-rating')[:4]
        )


class OrderCreateView(generics.CreateAPIView):
    """POST /api/orders/ — place a new order"""
    serializer_class = OrderCreateSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = serializer.save()
        # Return full order detail
        detail = OrderDetailSerializer(order)
        return Response(detail.data, status=status.HTTP_201_CREATED)


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/orders/<order_number>/"""
    queryset = Order.objects.prefetch_related('items').all()
    serializer_class = OrderDetailSerializer
    lookup_field = 'order_number'


class FeaturedProductsView(generics.ListAPIView):
    """GET /api/products/featured/ — featured products for hero"""
    serializer_class = ProductListSerializer

    def get_queryset(self):
        return Product.objects.filter(featured=True).order_by('-rating')[:6]


class StoreStatsView(APIView):
    """GET /api/stats/ — quick store statistics"""
    def get(self, request):
        return Response({
            'total_products': Product.objects.count(),
            'total_categories': Category.objects.count(),
            'total_orders': Order.objects.count(),
        })
