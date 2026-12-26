import { useState, useCallback, useMemo } from 'react';
import { View, ScrollView, RefreshControl, Text, type ImageSourcePropType } from 'react-native';
import { router } from 'expo-router';
import { useCategoriesQuery, useBannersQuery } from '@/src/hooks/queries';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { useCart } from '@/src/context/CartContext';
import { HomeHeader } from '@/src/components/home/HomeHeader';
import { PromoCarousel } from '@/src/components/home/PromoCarousel';
import { StoreStatusBanner } from '@/src/components/home/StoreStatusBanner';
import { ActiveOrderCard } from '@/src/components/home/ActiveOrderCard';
import { SearchBarButton } from '@/src/components/home/SearchBarButton';
import { CategoryGrid } from '@/src/components/home/CategoryGrid';
import { DrawerMenu } from '@/src/components/ui/DrawerMenu';

export default function HomeScreen() {
  const { totalItems } = useCart();

  const categoriesQ = useCategoriesQuery();
  const bannersQ = useBannersQuery();

  const categories = categoriesQ.data ?? [];
  const banners = bannersQ.data ?? [];
  const loading = categoriesQ.isPending || bannersQ.isPending;
  const refreshing = categoriesQ.isRefetching || bannersQ.isRefetching;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(0);

  const bannerImages = useMemo<ImageSourcePropType[]>(
    () => banners.map((b) => ({ uri: b.imageUrl })),
    [banners],
  );

  const onRefresh = useCallback(async () => {
    await Promise.all([categoriesQ.refetch(), bannersQ.refetch()]);
  }, [categoriesQ, bannersQ]);

  if (loading) return <LoadingState message="Cargando..." />;

  return (
    <View style={{ flex: 1, backgroundColor: '#ffffff' }}>
      <View
        onLayout={(e) => setHeaderHeight(e.nativeEvent.layout.height)}
        style={{ zIndex: 60, elevation: 60 }}
      >
        <HomeHeader
          totalItems={totalItems}
          menuOpen={drawerOpen}
          onMenuPress={() => setDrawerOpen((v) => !v)}
        />
      </View>
      <DrawerMenu visible={drawerOpen} onClose={() => setDrawerOpen(false)} topOffset={headerHeight} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#c1121f" />
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      >
        <PromoCarousel images={bannerImages} />

           <ActiveOrderCard />

            <StoreStatusBanner />

     

        <SearchBarButton onPress={() => router.push('/(cliente)/search')} />

        {categories.length > 0 ? (
          <CategoryGrid categories={categories} />
        ) : (
          <View style={{ alignItems: 'center', paddingTop: 60 }}>
            <Text className="font-lemon" style={{ color: '#6b6b6b', fontSize: 15 }}>
              Sin categorías disponibles
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
