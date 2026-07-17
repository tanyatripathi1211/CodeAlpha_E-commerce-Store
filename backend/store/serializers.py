from rest_framework import serializers
from .models import Category, Product, Order, OrderItem


class CategorySerializer(serializers.ModelSerializer):
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'icon', 'product_count']

    def get_product_count(self, obj):
        return obj.products.count()


class ProductListSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source='category.name', read_only=True)
    discount_percent = serializers.ReadOnlyField()
    in_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'price', 'compare_price',
            'discount_percent', 'image', 'badge', 'featured',
            'rating', 'review_count', 'in_stock', 'category_name',
            'stock',
        ]


class ProductDetailSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    discount_percent = serializers.ReadOnlyField()
    in_stock = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'description', 'specs',
            'price', 'compare_price', 'discount_percent',
            'stock', 'image', 'badge', 'featured',
            'rating', 'review_count', 'in_stock',
            'category', 'created_at',
        ]


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.ReadOnlyField()

    class Meta:
        model = OrderItem
        fields = ['id', 'product_name', 'product_image', 'price', 'quantity', 'line_total']


class OrderCreateSerializer(serializers.ModelSerializer):
    items = serializers.ListField(child=serializers.DictField(), write_only=True)

    class Meta:
        model = Order
        fields = [
            'first_name', 'last_name', 'email', 'phone',
            'address', 'city', 'state', 'zip_code', 'country',
            'notes', 'items',
        ]

    def create(self, validated_data):
        items_data = validated_data.pop('items')
        order = Order.objects.create(**validated_data)

        subtotal = 0
        for item in items_data:
            product_id = item.get('product_id')
            quantity = int(item.get('quantity', 1))
            try:
                product = Product.objects.get(id=product_id)
                price = product.price
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    product_name=product.name,
                    product_image=product.image,
                    price=price,
                    quantity=quantity,
                )
                subtotal += price * quantity
                # Deduct stock
                product.stock = max(0, product.stock - quantity)
                product.save(update_fields=['stock'])
            except Product.DoesNotExist:
                # Use raw values if product not found
                price = float(item.get('price', 0))
                OrderItem.objects.create(
                    order=order,
                    product=None,
                    product_name=item.get('name', 'Unknown'),
                    product_image=item.get('image', ''),
                    price=price,
                    quantity=quantity,
                )
                subtotal += price * quantity

        shipping = 0 if subtotal >= 50 else 9.99
        tax = round(subtotal * 0.08, 2)
        order.subtotal = round(subtotal, 2)
        order.shipping = shipping
        order.tax = tax
        order.total = round(subtotal + shipping + tax, 2)
        order.save()
        return order


class OrderDetailSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'first_name', 'last_name', 'email',
            'address', 'city', 'state', 'zip_code', 'country',
            'subtotal', 'shipping', 'tax', 'total',
            'status', 'items', 'created_at',
        ]
