import { useMemo } from 'react'
import { SectionList, StyleSheet, Text, View } from 'react-native'
import { ExpenseCategory } from '@/features/expenses/api/expenseCategoriesApi'
import { CardPosition, ExpenseCard, formatDayLabel } from '@/features/expenses/components/ExpenseCard'
import { Expense } from '@/features/expenses/types'
import { OnboardingExpense } from './onboardingStorage'

interface Props {
  expenses: OnboardingExpense[]
  categories: ExpenseCategory[]
  localCurrency: string
  ListHeaderComponent?: React.ComponentProps<typeof SectionList>['ListHeaderComponent']
  ListFooterComponent?: React.ComponentProps<typeof SectionList>['ListFooterComponent']
}

// Resumen de solo lectura de los gastos guardados en el onboarding. Reusa la misma tarjeta y el
// mismo agrupado por día que el tab Gastos, sin filtros, total ni acciones.
export function OnboardingExpenseList({ expenses, categories, localCurrency, ListHeaderComponent, ListFooterComponent }: Props) {
  const sections = useMemo(() => {
    const mapped: Expense[] = expenses.map((e, i) => {
      const cat = categories.find(c => c.id === e.categoryLocalId)
      return {
        id: i,
        amount: e.amount,
        description: e.description,
        date: e.date,
        currency: e.currency,
        detail: '',
        categoryId: cat?.id,
        categoryName: cat?.name,
        categoryColor: cat?.color,
        categoryIcon: cat?.icon,
      }
    })

    return mapped.reduce<{ title: string; data: Expense[] }[]>((acc, e) => {
      const day = e.date.slice(0, 10)
      const existing = acc.find(g => g.title === day)
      if (existing) existing.data.push(e)
      else acc.push({ title: day, data: [e] })
      return acc
    }, [])
  }, [expenses, categories])

  return (
    <SectionList
      sections={sections}
      keyExtractor={item => String(item.id)}
      ListHeaderComponent={ListHeaderComponent}
      ListFooterComponent={ListFooterComponent}
      renderItem={({ item, index, section }) => {
        const total = section.data.length
        const position: CardPosition =
          total === 1 ? 'only' :
          index === 0 ? 'first' :
          index === total - 1 ? 'last' : 'middle'
        return <ExpenseCard item={item} localCurrency={localCurrency} position={position} />
      }}
      renderSectionHeader={({ section: { title } }) =>
        title ? <Text style={styles.dayHeader}>{formatDayLabel(title)}</Text> : null
      }
      contentContainerStyle={styles.list}
      SectionSeparatorComponent={() => <View style={styles.sectionSeparator} />}
      showsVerticalScrollIndicator={false}
    />
  )
}

const styles = StyleSheet.create({
  list: { padding: 12 },
  dayHeader: {
    color: '#6b7280',
    fontSize: 10,
    fontWeight: '500',
    letterSpacing: 0.8,
    marginTop: 4,
  },
  sectionSeparator: { height: 16 },
})
