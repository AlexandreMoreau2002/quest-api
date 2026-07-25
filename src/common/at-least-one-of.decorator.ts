import { registerDecorator, type ValidationArguments } from 'class-validator';

export function AtLeastOneOf(fields: string[]) {
  return (target: object, propertyName: string) => {
    registerDecorator({
      name: 'atLeastOneOf',
      target: target.constructor,
      propertyName,
      constraints: [fields],
      validator: {
        validate(_value: unknown, arguments_: ValidationArguments) {
          return (arguments_.constraints[0] as string[]).some(
            (field) => (arguments_.object as Record<string, unknown>)[field] !== undefined,
          );
        },
        defaultMessage(arguments_: ValidationArguments) {
          return `At least one of ${((arguments_.constraints[0] as string[]).join(', '))} must be provided.`;
        },
      },
    });
  };
}
